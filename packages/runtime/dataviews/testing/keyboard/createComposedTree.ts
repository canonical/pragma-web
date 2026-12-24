import type { ComposedTree } from "./types.js";

/**
 * Make the readers of the composed tree. It runs in the page: it is sent
 * there as its own source, so it reads nothing outside itself.
 *
 * A node of a frame's document is an instance of no class of this page's:
 * what a node is, it is asked by its own properties.
 *
 * @returns The readers, over the page's document.
 */
export default function createComposedTree(): ComposedTree {
  /** The document a frame shows, where the page may read it; else null. */
  const readFramed = (element: Element): Document | null =>
    element.localName === "iframe"
      ? (element as HTMLIFrameElement).contentDocument
      : null;
  /** What an element shows inside it: its shadow tree, a slot's or a frame's content. */
  const listShown = (element: Element): readonly Element[] => {
    if (element.localName === "slot") {
      const assigned = (element as HTMLSlotElement).assignedElements();
      if (assigned.length > 0) {
        return assigned;
      }
    }
    const framed = readFramed(element)?.documentElement;
    return framed == null
      ? [...(element.shadowRoot ?? element).children]
      : [framed];
  };
  /**
   * The element that shows this one: its slot, its parent, its host, or the
   * frame of its document.
   */
  const findShownIn = (node: Node): Element | null => {
    const slot =
      node.nodeType === Node.ELEMENT_NODE
        ? (node as Element).assignedSlot
        : null;
    if (slot !== null) {
      return slot;
    }
    const parent = node.parentNode;
    switch (parent?.nodeType) {
      case Node.ELEMENT_NODE:
        return parent as Element;
      case Node.DOCUMENT_FRAGMENT_NODE:
        return (parent as Partial<ShadowRoot>).host ?? null;
      case Node.DOCUMENT_NODE:
        return (parent as Document).defaultView?.frameElement ?? null;
      default:
        return null;
    }
  };
  const queryAll = <TElement extends Element = HTMLElement>(
    selector: string,
    root: ParentNode = document,
  ): TElement[] => {
    const found: TElement[] = [];
    const visit = (element: Element): void => {
      if (element.matches(selector)) {
        found.push(element as TElement);
      }
      for (const shown of listShown(element)) {
        visit(shown);
      }
    };
    // Inside an element is what it shows: its shadow tree, where it has one.
    for (const child of root.nodeType === Node.ELEMENT_NODE
      ? listShown(root as Element)
      : root.children) {
      visit(child);
    }
    return found;
  };
  const closest = (element: Element, selector: string): Element | null => {
    let at: Element | null = element;
    while (at !== null && !at.matches(selector)) {
      at = findShownIn(at);
    }
    return at;
  };
  return {
    readActive: () => {
      let active = document.activeElement;
      while (active !== null) {
        const framed = readFramed(active);
        const inner = active.shadowRoot?.activeElement ?? framed?.activeElement;
        // A frame whose page holds the focus on no element has it itself.
        if (inner == null || inner === framed?.body) {
          break;
        }
        active = inner;
      }
      return active;
    },
    queryAll,
    query: <TElement extends Element = HTMLElement>(
      selector: string,
      root?: ParentNode,
    ) => queryAll<TElement>(selector, root).at(0) ?? null,
    closest,
    contains: (ancestor, node) => {
      let at: Node | null = node;
      while (at !== null && at !== ancestor) {
        at = findShownIn(at);
      }
      return at === ancestor;
    },
    readElementAt: (x, y) => {
      let top = document.elementFromPoint(x, y);
      // The point, in the viewport of the document `top` stands in.
      let at = { x, y };
      while (top !== null) {
        const framed = readFramed(top);
        if (framed !== null) {
          const box = top.getBoundingClientRect();
          at = {
            x: at.x - box.left - top.clientLeft,
            y: at.y - box.top - top.clientTop,
          };
        }
        const inner = (framed ?? top.shadowRoot)?.elementFromPoint(at.x, at.y);
        if (inner == null || inner === top) {
          break;
        }
        top = inner;
      }
      return top;
    },
    watchAdditions: (tell) => {
      const watched = new WeakSet<Node>();
      const observer = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node.nodeType !== Node.COMMENT_NODE) {
              tell(node);
            }
            if (node.nodeType === Node.ELEMENT_NODE) {
              watch(node as Element);
            }
          }
        }
      });
      /** Watch a tree of its own: a shadow tree, or a frame's page. */
      const watchApart = (tree: ShadowRoot | HTMLElement): void => {
        if (!watched.has(tree)) {
          watched.add(tree);
          observer.observe(tree, { childList: true, subtree: true });
        }
        watch(tree);
      };
      /** Watch each shadow tree and each frame's page a tree holds. */
      const watch = (tree: Element | ShadowRoot): void => {
        const elements = [
          ...(tree.nodeType === Node.ELEMENT_NODE ? [tree as Element] : []),
          ...tree.querySelectorAll("*"),
        ];
        for (const element of elements) {
          const apart = element.shadowRoot ?? readFramed(element)?.body;
          if (apart != null) {
            watchApart(apart);
          }
        }
      };
      watchApart(document.body);
    },
  };
}

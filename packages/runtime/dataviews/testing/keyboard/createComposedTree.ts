import type { ComposedTree } from "./types.js";

/**
 * Make the readers of the composed tree. It runs in the page: it is sent
 * there as its own source, so it reads nothing outside itself.
 *
 * @returns The readers, over the page's document.
 */
export default function createComposedTree(): ComposedTree {
  /** What an element shows inside it: its shadow tree, a slot's content. */
  const listShown = (element: Element): readonly Element[] => {
    if (element instanceof HTMLSlotElement) {
      const assigned = element.assignedElements();
      if (assigned.length > 0) {
        return assigned;
      }
    }
    return [...(element.shadowRoot ?? element).children];
  };
  /** The element that shows this one: its slot, its parent, or its host. */
  const findShownIn = (node: Node): Element | null => {
    if (node instanceof Element && node.assignedSlot !== null) {
      return node.assignedSlot;
    }
    const parent = node.parentNode;
    return parent instanceof ShadowRoot
      ? parent.host
      : parent instanceof Element
        ? parent
        : null;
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
    for (const child of root instanceof Element
      ? listShown(root)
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
      while (active?.shadowRoot?.activeElement != null) {
        active = active.shadowRoot.activeElement;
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
      while (top?.shadowRoot != null) {
        const inner = top.shadowRoot.elementFromPoint(x, y);
        if (inner === null || inner === top) {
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
            if (node instanceof Element) {
              watch(node);
            }
          }
        }
      });
      /** Watch a tree, and each shadow tree its elements hold. */
      const watch = (tree: Element | ShadowRoot): void => {
        if (tree instanceof ShadowRoot && !watched.has(tree)) {
          watched.add(tree);
          observer.observe(tree, { childList: true, subtree: true });
        }
        const elements = [
          ...(tree instanceof Element ? [tree] : []),
          ...tree.querySelectorAll("*"),
        ];
        for (const { shadowRoot } of elements) {
          if (shadowRoot !== null) {
            watch(shadowRoot);
          }
        }
      };
      observer.observe(document.body, { childList: true, subtree: true });
      watch(document.body);
    },
  };
}

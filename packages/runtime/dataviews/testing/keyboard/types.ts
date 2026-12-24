/**
 * What a walk's page code reads a page by, through every open shadow root:
 * a binding may draw each part inside one, where the document names only the
 * host. In a page without shadow roots each answers as the document's own
 * method of the same name does.
 */
export type ComposedTree = {
  /** The element that has the focus; the body or null where none has. */
  readonly readActive: () => Element | null;
  /** Every element a selector matches, in the order the page shows them. */
  readonly queryAll: <TElement extends Element = HTMLElement>(
    selector: string,
    root?: ParentNode,
  ) => TElement[];
  /** The first of them, or null. */
  readonly query: <TElement extends Element = HTMLElement>(
    selector: string,
    root?: ParentNode,
  ) => TElement | null;
  /** The nearest element a selector matches, from this one outwards. */
  readonly closest: (element: Element, selector: string) => Element | null;
  /** Whether a node is this element or stands inside it. */
  readonly contains: (ancestor: Element, node: Node | null) => boolean;
  /** The innermost element drawn at a point of the viewport. */
  readonly readElementAt: (x: number, y: number) => Element | null;
  /**
   * Tell of every element or text added anywhere in the page from now on.
   * A comment is no content, and is never told.
   */
  readonly watchAdditions: (tell: (node: Node) => void) => void;
};

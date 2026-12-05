/** An icon's content with its internal ids scoped to the symbol id. */
export type ScopedContent = {
  /** The content, each internal id prefixed with the id placeholder. */
  content: string;
  /** Whether the content holds an id of its own, such as a mask's. */
  hasInternalIds: boolean;
};

/** One SVG tag, respelled in JSX. */
export type JsxTag = {
  /** Whether the tag opens an element, closes one, or closes itself. */
  kind: "open" | "close" | "self";
  /** The element name, such as `path`. */
  name: string;
  /** The JSX attributes, such as `fillRule="evenodd"`. */
  attributes: readonly string[];
};

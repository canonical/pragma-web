/**
 * The value of a property of an element: a string, a number, a boolean, a
 * list of strings or numbers (a class list), or absent.
 */
export type MarkdownPropertyValue =
  | string
  | number
  | boolean
  | (string | number)[]
  | null
  | undefined;

/** The properties of an element, by hast property name (`className`). */
export type MarkdownProperties = {
  [name: string]: MarkdownPropertyValue;
};

/** Text, in an HTML syntax tree. */
export type MarkdownText = {
  readonly type: "text";
  value: string;
};

/**
 * An element, in an HTML syntax tree: an HTML element, or a tag drawn by a
 * component (a name that starts with a capital letter).
 */
export type MarkdownElement = {
  readonly type: "element";
  tagName: string;
  properties: MarkdownProperties;
  children: MarkdownContent[];
  /**
   * On a fenced code block's `code`, the meta string written after its
   * language (`title="a.ts"`), which a component may read and which is never
   * drawn as an attribute.
   */
  data?: { meta: string };
};

/** What an element or a root holds. */
export type MarkdownContent = MarkdownElement | MarkdownText;

/**
 * The root of an HTML syntax tree. Every tree the reader returns is plain
 * data of these four types, a subset of hast (`hast`'s `Root`), so a tree
 * can be handed to any hast utility.
 */
export type MarkdownRoot = {
  readonly type: "root";
  children: MarkdownContent[];
};

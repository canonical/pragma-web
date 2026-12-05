import type { Root } from "hast";

/**
 * A Markdown document read into its HTML syntax tree (hast): plain data that
 * survives `JSON.stringify` and `JSON.parse` unchanged, so it can be computed
 * once, stored or sent over the network, and drawn later by a drawer such as
 * `MarkdownTree` in `@canonical/markdown-react`.
 */
export type MarkdownTreeData = Root;

/** A problem found while reading a document, at a position in its source. */
export type MarkdownError = {
  /** The line of the source the problem is on, from 1. */
  readonly line: number;
  /** The column of the source the problem starts at, from 1. */
  readonly column: number;
  /** What is wrong, in a sentence meant for the document's author. */
  readonly message: string;
};

/** Options accepted by `readMarkdown`. */
export type ReadMarkdownOptions = {
  /**
   * Whether to sanitise the tree against a GitHub-like allow-list. Defaults
   * to `true`. Raw HTML in the source never becomes elements either way:
   * sanitised, it is removed; unsanitised, it is kept as literal text.
   */
  readonly sanitize?: boolean;
  /**
   * The tags the text may use, such as `["Callout", "Icon"]`: names that
   * start with a capital letter. Other names are ignored. With none, the
   * text is plain Markdown, and `<` before a letter is raw HTML. Defaults to
   * none.
   */
  readonly tags?: readonly string[];
  /**
   * The longest text to read, in characters (UTF-16 code units). A longer
   * text is refused before parsing: the tree is empty and the error says
   * why. Defaults to `DEFAULT_MAX_LENGTH`, 64 KiB.
   */
  readonly maxLength?: number;
  /**
   * How deep the text may nest: blockquotes, lists, emphasis and tags inside
   * one another. A deeper text is refused: the tree is empty and the error
   * says why. Defaults to `DEFAULT_MAX_DEPTH`, 128.
   */
  readonly maxDepth?: number;
};

/** What `readMarkdown` returns. */
export type ReadMarkdownResult = {
  /** The text's HTML syntax tree, ready to draw. */
  readonly tree: MarkdownTreeData;
  /**
   * The problems found: in the text's tags, or a limit the text goes past.
   * A text with problems in its tags still has a tree, the text read as
   * plain Markdown; a text past a limit has an empty tree.
   */
  readonly errors: readonly MarkdownError[];
};

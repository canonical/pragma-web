import type { Root } from "hast";

/**
 * A Markdown document read into its HTML syntax tree (hast): plain data that
 * survives `JSON.stringify` and `JSON.parse` unchanged, so it can be computed
 * once, stored or sent over the network, and drawn later by `MarkdownTree`.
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
};

/** What `readMarkdown` returns. */
export type ReadMarkdownResult = {
  /** The document's HTML syntax tree, ready for `MarkdownTree`. */
  readonly tree: MarkdownTreeData;
  /**
   * The problems found while reading, in source order. A document with
   * problems still has a tree.
   */
  readonly errors: readonly MarkdownError[];
};

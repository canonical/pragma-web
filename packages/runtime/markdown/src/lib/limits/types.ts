/**
 * The limits `readMarkdown` refuses a text past. The parser reads every
 * text in time that grows about linearly with its length, so a limit on
 * length bounds the time; a limit on nesting bounds the stack.
 */
export type MarkdownLimits = {
  /** The longest text, in characters (UTF-16 code units), checked before parsing. */
  readonly maxLength: number;
  /**
   * How deep the text's tree may nest, in elements. The parser stops
   * nesting one level deeper, and the reader refuses any tree deeper than
   * this, so no step that walks the tree can overflow the stack.
   */
  readonly maxDepth: number;
};

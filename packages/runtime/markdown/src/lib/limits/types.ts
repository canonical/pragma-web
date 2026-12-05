import type { MarkdownError } from "../readMarkdown/types.js";

/**
 * The limits `readMarkdown` refuses a text past. Some structures make the
 * Markdown parser take time that grows faster than the text: a few kilobytes
 * of them can hold it for seconds. All but `maxDepth` are checked by a scan
 * of the text in linear time before it is parsed. Counts per paragraph reset
 * at a blank line; fenced code and inline code are not counted.
 */
export type MarkdownLimits = {
  /** The longest text, in characters (UTF-16 code units). */
  readonly maxLength: number;
  /**
   * How deep the parsed text may nest, checked after parsing and before any
   * step that walks the tree recursively, so a deep text cannot overflow
   * the stack.
   */
  readonly maxDepth: number;
  /**
   * The longest run of `*`, `_` or `~` inside a paragraph (a thematic break
   * line is exempt). Stops nested emphasis (`*****a*****`), slow in the
   * parser's emphasis resolver.
   */
  readonly maxDelimiterRun: number;
  /**
   * How many runs of `*`, `_` or `~` that can open or close emphasis one
   * paragraph may hold, by CommonMark's flanking rules. Stops long chains of
   * emphasis (`*a *a *a … a* a* a*`), slow in the same resolver.
   */
  readonly maxEmphasisRuns: number;
  /**
   * How deep matched `[` … `]` may nest. Stops nested links and images
   * (`[[[[a](b)](b)](b)`), slow in GFM's autolink-literal and footnote
   * extensions.
   */
  readonly maxBracketDepth: number;
  /** How many `>` markers one line may start with. Stops deeply nested quotes. */
  readonly maxQuoteDepth: number;
  /**
   * How deep a line's list markers and indentation may nest lists. Stops
   * chained list markers (`- - - - a`), slow in the parser's containers.
   */
  readonly maxListDepth: number;
  /** How deep tags may nest, when the text may use tags. */
  readonly maxTagDepth: number;
  /** How many footnote references (`[^…`) the text may hold. */
  readonly maxFootnotes: number;
  /**
   * How many setext headings (a text line underlined with `=` or `-`) the
   * text may hold. Stops long runs of them, slow in the parser's line edits.
   * `#` headings are not limited.
   */
  readonly maxSetextHeadings: number;
  /**
   * How many separate blockquotes the text may hold. Stops long runs of
   * them, slow in the parser's containers.
   */
  readonly maxBlockquotes: number;
};

/** What reading throws when a text goes past a limit. */
export type LimitExceeded = {
  /** Marks the value as a limit being exceeded. */
  readonly limitExceeded: true;
  /** The error `readMarkdown` reports for it. */
  readonly error: MarkdownError;
};

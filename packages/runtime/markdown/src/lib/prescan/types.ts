/** What the scan carries from one line to the next. */
export type ScanState = {
  /** The line being scanned, from 1. */
  line: number;
  /** The fence a code block opened with, while inside one. */
  fence: string | undefined;
  /** Whether the previous line was paragraph text a setext underline could follow. */
  previousIsText: boolean;
  /** Whether the previous line was in a blockquote. */
  previousIsQuote: boolean;
  /** Open `[` in the current paragraph. */
  bracketDepth: number;
  /** Emphasis runs that can open or close, in the current paragraph. */
  emphasisRuns: number;
  /** Open tags. */
  tagDepth: number;
  /** Footnote references so far. */
  footnotes: number;
  /** Setext headings so far. */
  setextHeadings: number;
  /** Separate blockquotes so far. */
  blockquotes: number;
};

/** A limit a line went past: what, and at which column. */
export type ScanFinding = {
  readonly message: string;
  readonly column: number;
};

/** Options of `scanText`. */
export type ScanOptions = {
  /** Whether the text may use tags, so their nesting is counted. */
  readonly tags: boolean;
};

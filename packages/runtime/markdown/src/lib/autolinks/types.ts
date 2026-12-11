/**
 * A piece of a run of text: plain text, or a literal autolink, whose text
 * is what the link shows and `href` where it leads, before encoding.
 */
export type AutolinkPiece = {
  readonly text: string;
  readonly href?: string;
};

/** Constant-time questions about the ranges of one text. */
export type TextIndex = {
  /** Where the last `.` before an offset is, or `-1`. */
  readonly lastDotBefore: (at: number) => number;
  /** How many `_` a range holds. */
  readonly underscores: (from: number, to: number) => number;
  /** How many ASCII letters and digits a range holds. */
  readonly alphanumerics: (from: number, to: number) => number;
  /** How many characters other than `.` and `_` a range holds. */
  readonly others: (from: number, to: number) => number;
};

/** A literal autolink the parser reads: its range, and where it leads. */
export type ParsedLink = {
  readonly start: number;
  readonly end: number;
  readonly href: string;
};

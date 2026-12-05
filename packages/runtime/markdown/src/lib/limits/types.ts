import type { MarkdownError } from "../readMarkdown/types.js";

/** What reading throws when a text goes past a limit. */
export type LimitExceeded = {
  /** Marks the value as a limit being exceeded. */
  readonly limitExceeded: true;
  /** The error `readMarkdown` reports for it. */
  readonly error: MarkdownError;
};

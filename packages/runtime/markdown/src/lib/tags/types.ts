import type { MarkdownError } from "../readMarkdown/types.js";

/** Options of `remarkTags`. */
export type RemarkTagsOptions = {
  /** The tags a text may use. */
  readonly tags: ReadonlySet<string>;
  /** Where the problems found are reported, in source order. */
  readonly errors: MarkdownError[];
};

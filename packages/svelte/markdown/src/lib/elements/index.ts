import type { MarkdownComponents } from "../types.js";
import { MarkdownBlockquote } from "./MarkdownBlockquote/index.js";
import { MarkdownCodeBlock } from "./MarkdownCodeBlock/index.js";
import { MarkdownTable } from "./MarkdownTable/index.js";

export * from "./MarkdownBlockquote/index.js";
export * from "./MarkdownCodeBlock/index.js";
export * from "./MarkdownTable/index.js";

/**
 * The design-system elements a Markdown document renders through:
 * admonitions as announcements, fenced code as a scrollable code block, and
 * tables with the design system's spacing. Inline code is a plain `<code>`:
 * the Svelte design system has no inline-code element yet.
 *
 * Headings need no entry: their ids come from `readMarkdown`, so an
 * `h1`–`h6` override receives the `id` among its props.
 *
 * A `components` map replaces this one rather than merging with it. To keep
 * these elements and change one, spread them:
 * `{ ...defaultComponents, a: Link }`.
 */
export const defaultComponents: MarkdownComponents = {
  blockquote: MarkdownBlockquote,
  pre: MarkdownCodeBlock,
  table: MarkdownTable,
};

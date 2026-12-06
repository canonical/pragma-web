/**
 * @canonical/markdown-svelte
 *
 * Renders Markdown, and Markdown with tags, through design-system elements
 * in Svelte. Reading is done by `@canonical/markdown-core`; this package
 * draws.
 */

export { defaultComponents } from "./elements/index.js";
export * from "./Markdown/index.js";
export * from "./MarkdownTree/index.js";
export type {
  MarkdownComponents,
  MarkdownElementAttributes,
  MarkdownElementProps,
  MarkdownTagComponent,
  MarkdownTagProps,
} from "./types.js";

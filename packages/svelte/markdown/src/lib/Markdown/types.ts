import type { MarkdownComponents } from "../types.js";

/**
 * Props accepted by `Markdown`.
 *
 * `Markdown` draws the document's elements with no root element of its own,
 * so it does not take the attributes of one.
 */
export type MarkdownProps = {
  /** The Markdown document to render. */
  readonly source: string;
  /**
   * Which component renders each HTML element, keyed by tag name, and, under
   * capitalised keys, the tags the text may use. Replaces
   * `defaultComponents` rather than merging with it; spread
   * `defaultComponents` into the map to keep them. Defaults to
   * `defaultComponents`.
   */
  readonly components?: MarkdownComponents;
  /**
   * Whether raw HTML in the text is removed (`true`, the default) or shown as
   * literal text (`false`). It never becomes live markup either way, and
   * everything drawn is guarded the same way.
   */
  readonly sanitize?: boolean;
};

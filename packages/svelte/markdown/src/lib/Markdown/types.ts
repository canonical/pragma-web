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
   * Whether to sanitise the rendered HTML against a GitHub-like allow-list.
   * Defaults to `true`.
   *
   * Raw HTML in the source never becomes live markup either way: sanitised,
   * it is removed; unsanitised, it is shown as literal text. Turn sanitising
   * off only for trusted documents whose other attributes must survive.
   * Links and image sources with an unsafe protocol are emptied either way.
   */
  readonly sanitize?: boolean;
};

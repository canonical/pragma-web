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
  /**
   * What every id the document draws starts with, and every reference to
   * one: its headings', its footnotes' and its footnotes heading's. Give
   * each document on a page its own (`$props.id()` is one), so their ids
   * never collide. Defaults to none: `user-content-hello`, `footnote-label`.
   */
  readonly idPrefix?: string;
  /**
   * Extra schemes a link may use, such as `["ds"]` for `[Button](ds:Button)`,
   * kept on the `href` as written for the `a` override to draw: links only,
   * never images or tags. `javascript`, `vbscript`, `data`, `blob` and
   * `file` throw. Defaults to none.
   */
  readonly linkSchemes?: readonly string[];
};

import type { MarkdownLimits, TagKinds } from "@canonical/markdown-core";
import type { MarkdownComponents } from "../types.js";

/**
 * Props accepted by `Markdown`.
 *
 * `Markdown` renders the document's elements as a fragment, with no root
 * element of its own, so it is exempt from the convention that a component's
 * props extend its root element's native props.
 *
 * There is deliberately no prop for extra unified plugins: every plugin
 * `Markdown` runs is synchronous, which is what lets it render in a single
 * pass on the server. An asynchronous plugin cannot be passed by mistake.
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
   * What becomes of raw HTML in the source, which never becomes live markup
   * either way: removed when `true`, the default, or shown as literal text
   * when `false`. Everything else is drawn the same either way: only the
   * elements and properties Markdown produces, with links and image sources
   * that use an unsafe protocol losing it.
   */
  readonly sanitize?: boolean;
  /**
   * What every id the document draws starts with, and every reference to
   * one: its headings', its footnotes' and its footnotes heading's. Give
   * each document on a page its own (`useId()` is one), so their ids never
   * collide. Defaults to none: `user-content-hello`, `footnote-label`.
   */
  readonly idPrefix?: string;
  /**
   * Extra schemes a link may use, such as `["ds"]` for `[Button](ds:Button)`,
   * kept on the `href` as written for the `a` override to draw: links only,
   * never images or tags. `javascript`, `vbscript`, `data`, `blob` and
   * `file` throw. Defaults to none.
   */
  readonly linkSchemes?: readonly string[];
  /**
   * What each tag's component draws: `block`, `inline` or `interactive`. A
   * tag of a declared kind is placed as the HTML element of its kind, so an
   * interactive tag never sits in a link and a block tag never in a line,
   * and the browser keeps the server's HTML. Defaults to none: an
   * undeclared tag sits wherever text may, and what it draws is its
   * component's responsibility.
   */
  readonly tagKinds?: TagKinds;
  /**
   * Limits to read and draw the text with, in place of `DEFAULT_LIMITS`. A
   * text past one is drawn as written, in one paragraph of plain text.
   */
  readonly limits?: Partial<MarkdownLimits>;
};

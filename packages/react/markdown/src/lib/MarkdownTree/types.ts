import type { MarkdownTreeData } from "@canonical/markdown-core";
import type { MarkdownComponents } from "../types.js";

/**
 * Props accepted by `MarkdownTree`.
 *
 * `MarkdownTree` renders the tree's elements as a fragment, with no root
 * element of its own, so it is exempt from the convention that a component's
 * props extend its root element's native props.
 */
export type MarkdownTreeProps = {
  /**
   * The HTML syntax tree to draw, as `readMarkdown` returns it, or as it
   * comes back from storage. It is not trusted: anything `readMarkdown`
   * could not have produced is refused while drawing.
   */
  readonly tree: MarkdownTreeData;
  /**
   * Which component renders each HTML element, keyed by tag name. Replaces
   * `defaultComponents` rather than merging with it; spread
   * `defaultComponents` into the map to keep them. Defaults to
   * `defaultComponents`.
   */
  readonly components?: MarkdownComponents;
  /**
   * Whether to sanitise the tree again before drawing it, with the schema
   * `readMarkdown` uses. Defaults to `true`. Pass `false` only to draw a tree
   * read with `sanitize: false` from a trusted text; the structural checks
   * (no script, no event handler, no unsafe link, no tag without a
   * component) apply either way.
   */
  readonly sanitize?: boolean;
};

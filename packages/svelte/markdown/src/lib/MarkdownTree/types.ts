import type { MarkdownTreeData } from "@canonical/markdown-core";
import type { ElementContent } from "hast";
import type { MarkdownComponents } from "../types.js";

/**
 * Props accepted by `MarkdownTree`.
 *
 * `MarkdownTree` draws the tree's elements with no root element of its own,
 * so it does not take the attributes of one.
 */
export type MarkdownTreeProps = {
  /**
   * The HTML syntax tree to draw, as `readMarkdown` returns it, or as it
   * comes back from storage. It is not trusted: anything `readMarkdown`
   * could not have produced is refused while drawing.
   */
  readonly tree: MarkdownTreeData;
  /**
   * Which component renders each HTML element, keyed by tag name, and, under
   * capitalised keys, the tags that are drawn. Replaces `defaultComponents`
   * rather than merging with it; spread `defaultComponents` into the map to
   * keep them. Defaults to `defaultComponents`.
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

/** Props of the internal component that draws a list of guarded nodes. */
export type MarkdownNodesProps = {
  /** The nodes to draw, from a tree `guardTree` returned. */
  readonly nodes: readonly ElementContent[];
  /** The components map the tree is drawn through. */
  readonly components: MarkdownComponents;
};

import type {
  MarkdownContent,
  MarkdownLimits,
  MarkdownTreeData,
  TagKinds,
} from "@canonical/markdown-core";
import type { GuardLimit } from "@canonical/markdown-core/draw";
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
   * could not have produced is refused while drawing. Give it the
   * `idPrefix` and `linkSchemes` the text was read with.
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
  /**
   * What each tag's component draws (`block`, `inline`, `interactive`), as
   * the tree was read with: a tag of a declared kind is placed as the HTML
   * element of its kind. Defaults to none.
   */
  readonly tagKinds?: TagKinds;
  /**
   * The limits the tree was read with (`readMarkdown`'s `limits`): a tree
   * deeper or larger than a text within them could make is not drawn.
   * Defaults to `DEFAULT_LIMITS`.
   */
  readonly limits?: Partial<MarkdownLimits>;
  /**
   * Called when the tree goes past its limits or holds a node twice, with
   * the limit met (`GuardLimit`); the tree is then not drawn at all, never
   * drawn cut short. It is called while rendering, on the server too: record
   * or log what it reports, do not set state.
   */
  readonly onLimit?: (limit: GuardLimit) => void;
};

/** Props of the internal component that draws a list of guarded nodes. */
export type MarkdownNodesProps = {
  /** The nodes to draw, from a tree `guardTree` returned. */
  readonly nodes: readonly MarkdownContent[];
  /** The components map the tree is drawn through. */
  readonly components: MarkdownComponents;
};

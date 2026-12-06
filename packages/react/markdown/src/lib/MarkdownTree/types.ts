import type {
  MarkdownLimits,
  MarkdownTreeData,
  TagKinds,
} from "@canonical/markdown-core";
import type { GuardLimit } from "@canonical/markdown-core/draw";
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
   * could not have produced is refused while drawing, whether the text was
   * read sanitised or not.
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
   * The id prefix the tree was read with (`readMarkdown`'s `idPrefix`):
   * an id that does not start with it is not drawn. Defaults to none.
   */
  readonly idPrefix?: string;
  /**
   * The extra link schemes the tree was read with (`readMarkdown`'s
   * `linkSchemes`): a link's `href` that uses one is drawn as written.
   * Defaults to none.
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

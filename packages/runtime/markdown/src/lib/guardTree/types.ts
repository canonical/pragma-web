import type { TagKinds, TagList } from "../tags/types.js";

/** Options accepted by `guardTree`. */
export type GuardTreeOptions = {
  /**
   * Tag names to draw besides the HTML elements Markdown produces, or the
   * drawer's components map itself, whose keys with a component are drawn:
   * an entry with no component (`undefined` or `null`) is refused, as is an
   * element whose tag is in neither.
   */
  readonly tagNames?: TagList;
  /**
   * How deep the tree may nest; deeper elements are refused. Defaults to
   * `MAX_TREE_DEPTH`.
   */
  readonly maxDepth?: number;
  /**
   * How many nodes the tree may hold, in document order; the nodes past
   * it are refused. Defaults to `MAX_TREE_NODES`.
   */
  readonly maxNodes?: number;
  /**
   * The id prefix the tree was read with (`readMarkdown`'s `idPrefix`): an
   * id of an HTML element, or a reference to one, that does not start with
   * it is dropped. Defaults to none.
   */
  readonly idPrefix?: string;
  /**
   * The extra schemes the tree was read with (`readMarkdown`'s
   * `linkSchemes`): a link's `href` that uses one is kept, as written; on
   * any other property, and with no such option, it is removed as unsafe.
   * A dangerous scheme throws, as when reading. Defaults to none.
   */
  readonly linkSchemes?: readonly string[];
  /**
   * What each tag draws (`TagKinds`): a tag of a declared kind is placed,
   * and its content checked, as the HTML element of that kind is. A tag
   * with no kind sits wherever text may. Defaults to none.
   */
  readonly tagKinds?: TagKinds;
};

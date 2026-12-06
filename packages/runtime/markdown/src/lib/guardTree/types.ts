/** Options accepted by `guardTree`. */
export type GuardTreeOptions = {
  /**
   * Tag names to draw besides the HTML elements Markdown produces: the keys
   * of the drawer's components map. An element whose tag is in neither is
   * refused.
   */
  readonly tagNames?: Iterable<string>;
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
};

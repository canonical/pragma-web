/** Options accepted by `guardTree`. */
export type GuardTreeOptions = {
  /**
   * Tag names to draw besides the HTML elements Markdown produces: the keys
   * of the drawer's components map. An element whose tag is in neither is
   * refused.
   */
  readonly tagNames?: Iterable<string>;
  /**
   * Whether to sanitise the tree with the schema `readMarkdown` uses, after
   * the structural checks. Defaults to `true`; pass `false` only for a tree
   * read with `sanitize: false` from a trusted text.
   */
  readonly sanitize?: boolean;
  /**
   * How deep the tree may nest; deeper elements are refused. Defaults to
   * `MAX_TREE_DEPTH`.
   */
  readonly maxDepth?: number;
};

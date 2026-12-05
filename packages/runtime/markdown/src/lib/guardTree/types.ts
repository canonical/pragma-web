/** Options accepted by `guardTree`. */
export type GuardTreeOptions = {
  /**
   * Tag names to draw besides the HTML elements Markdown produces: the keys
   * of the drawer's components map. An element whose tag is in neither is
   * refused.
   */
  readonly tagNames?: Iterable<string>;
};

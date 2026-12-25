/**
 * Properties of the search.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsSearchProps = {
  /**
   * The input's visible label, which names the search; the messages' `search`
   * by default. Attribute `label`.
   */
  label?: string | undefined;
  /**
   * What the empty input shows: its own `placeholder`, which the page cannot
   * reach. Attribute `placeholder`.
   */
  placeholder?: string | undefined;
  /**
   * What the browser may fill in: the input's own `autocomplete`, which the
   * page cannot reach. Attribute `autocomplete`.
   */
  autocomplete?: string | undefined;
  /**
   * A hint tied to the input for assistive technology, which an id of the
   * page's does not reach. Attribute `description`.
   */
  description?: string | undefined;
};

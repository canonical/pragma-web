/**
 * Properties of the search.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsSearchProps = {
  /** Its name; the messages' `search` by default. Attribute `label`. */
  label?: string | undefined;
  /** The input's own `placeholder`. Attribute `placeholder`. */
  placeholder?: string | undefined;
  /** The input's own `autocomplete`. Attribute `autocomplete`. */
  autocomplete?: string | undefined;
  /**
   * A hint tied to the input: the ids of the page do not reach it. Attribute
   * `description`.
   */
  description?: string | undefined;
};

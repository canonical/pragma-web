/**
 * Properties of the filters.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsFiltersProps = {
  /**
   * The group's legend, which names it; the messages' `filters` by default.
   * Attribute `label`.
   */
  label?: string | undefined;
  /**
   * The fields whose controls show by default, in the order given. Every other
   * field the source can filter waits in the disclosure the messages'
   * `moreFilters` names, and a restricted field always shows, so an applied
   * restriction is never hidden. Left out or empty, every field shows. A
   * template does not check the names: one the collection lacks throws when it
   * draws. Property only.
   */
  primary?: readonly string[] | undefined;
};

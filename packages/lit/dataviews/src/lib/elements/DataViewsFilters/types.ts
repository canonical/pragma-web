/**
 * Properties of the filters.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsFiltersProps = {
  /** Its name; the messages' `filters` by default. Attribute `label`. */
  label?: string | undefined;
  /**
   * The fields shown by default, in order; all of them when left out. A
   * restricted field always shows. A template does not check the names: one the
   * collection lacks throws when it draws. Property only.
   */
  primary?: readonly string[] | undefined;
};

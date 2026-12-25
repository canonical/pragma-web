/**
 * Properties of the action bar.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsActionBarProps = {
  /**
   * The group's accessible name; the messages' `actionBar` by default.
   * Attribute `label`.
   */
  label?: string | undefined;
  /** Shows no count of the selected rows. Attribute `hide-count`, reflected. */
  hideCount?: boolean;
};

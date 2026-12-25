import type {
  QueryBarConfig,
  QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";

/**
 * Properties of the query bar.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsQueryBarProps = {
  /**
   * The field's name; the messages' `queryBar` by default. Attribute `label`.
   */
  label?: string | undefined;
  /**
   * The fields shown as quick filters beside the field, in order. A name takes
   * the arrangement its field suits; an entry with an `arrangement` takes that
   * one. A name the collection lacks throws when it draws. Property only.
   */
  quickFilters?: QuickFiltersConfig["fields"] | undefined;
  /**
   * Named values for each field, offered first among its value options and
   * resolved when committed. A name the collection lacks throws when it draws.
   * Property only.
   */
  presets?: QueryBarConfig["presets"] | undefined;
};

/**
 * Lit bindings for `@canonical/dataviews-core`: the columns a table shows, the
 * controllers and the directive that read the root, and every type.
 *
 * This entry registers no element, so its element names are types. An element
 * is registered by importing its own entry, `@canonical/dataviews-lit/<Name>`,
 * whose default export is the class. A tag is typed as soon as this entry is
 * imported, registered or not: a missing entry leaves an unknown element, which
 * the compiler cannot tell.
 *
 * @packageDocumentation
 */

export type {
  DataTableColumn,
  DeclaredColumns,
  DisplayFieldCellProps,
} from "./lib/columns/index.js";
export { createColumns } from "./lib/columns/index.js";
export {
  DataViewsController,
  DataViewsResetController,
  DataViewsValueController,
} from "./lib/controllers/index.js";
export { observe } from "./lib/directives/index.js";
export type {
  DataTableSettingsMenuProps,
  default as DataTableSettingsMenu,
} from "./lib/elements/DataTableSettingsMenu/index.js";
export type {
  DataViewsProps,
  default as DataViews,
} from "./lib/elements/DataViews/index.js";
export type {
  DataViewsActionBarProps,
  default as DataViewsActionBar,
} from "./lib/elements/DataViewsActionBar/index.js";
export type {
  DataViewsFiltersProps,
  default as DataViewsFilters,
} from "./lib/elements/DataViewsFilters/index.js";
export type {
  DataViewsPaginationProps,
  default as DataViewsPagination,
} from "./lib/elements/DataViewsPagination/index.js";
export type {
  DataViewsQueryBarProps,
  default as DataViewsQueryBar,
} from "./lib/elements/DataViewsQueryBar/index.js";
export type {
  DataViewsSavedViewsProps,
  default as DataViewsSavedViews,
} from "./lib/elements/DataViewsSavedViews/index.js";
export type {
  DataViewsSearchProps,
  default as DataViewsSearch,
} from "./lib/elements/DataViewsSearch/index.js";
export type {
  DataViewsSortPanelProps,
  default as DataViewsSortPanel,
} from "./lib/elements/DataViewsSortPanel/index.js";
export type {
  DataViewsTableProps,
  default as DataViewsTable,
} from "./lib/elements/DataViewsTable/index.js";

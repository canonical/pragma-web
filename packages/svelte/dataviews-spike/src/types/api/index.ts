/**
 * The public surface of `@canonical/dataviews-svelte`: exactly what its root
 * exports, and nothing else. `./virtualization` and `./kit` are entries of
 * their own; `private.ts` holds what has stories and no import path.
 *
 * It follows React after its clean-up (DVB14).
 */
import type {
  CreateColumns,
  DataTableColumnContentComponent,
} from "./columns.js";
import type {
  DataViewsActionBarComponent,
  DataViewsFiltersComponent,
  DataViewsPaginationComponent,
  DataViewsQueryBarComponent,
  DataViewsSavedViewsComponent,
  DataViewsSearchComponent,
  DataViewsSortPanelComponent,
} from "./controls.js";
import type { DataViewsComponent } from "./root.js";
import type { GetDataViews, UseDataViewsValue, UseReset } from "./scope.js";
import type {
  DataTableSettingsMenuComponent,
  DataViewsTableComponent,
} from "./table.js";

export type {
  DataTableCellProps,
  DataTableColumn,
  DataTableColumnContentProps,
  DataTableHeaderProps,
  DeclaredColumns,
} from "./columns.js";
export type {
  DataViewsActionBarProps,
  DataViewsFiltersProps,
  DataViewsPaginationProps,
  DataViewsQueryBarProps,
  DataViewsSavedViewsProps,
  DataViewsSearchProps,
  DataViewsSortPanelProps,
} from "./controls.js";
export type { DataViewsProps } from "./root.js";
export type {
  DataTableSettingsMenuProps,
  DataViewsTableProps,
} from "./table.js";

export declare const DataViews: DataViewsComponent;

export declare const DataTableColumnContent: DataTableColumnContentComponent;
export declare const DataTableSettingsMenu: DataTableSettingsMenuComponent;
export declare const DataViewsTable: DataViewsTableComponent;

export declare const DataViewsActionBar: DataViewsActionBarComponent;
export declare const DataViewsFilters: DataViewsFiltersComponent;
export declare const DataViewsPagination: DataViewsPaginationComponent;
export declare const DataViewsQueryBar: DataViewsQueryBarComponent;
export declare const DataViewsSavedViews: DataViewsSavedViewsComponent;
export declare const DataViewsSearch: DataViewsSearchComponent;
export declare const DataViewsSortPanel: DataViewsSortPanelComponent;

export declare const createColumns: CreateColumns;
export declare const getDataViews: GetDataViews;
export declare const useDataViewsValue: UseDataViewsValue;
export declare const useReset: UseReset;

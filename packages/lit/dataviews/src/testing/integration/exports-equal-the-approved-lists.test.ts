import { describe, expect, it } from "vitest";
import { readEntryExports } from "../../../testing/index.js";

/** The approved names of every entry, sorted as the reader sorts them. */
const APPROVED: Readonly<Record<string, readonly string[]>> = {
  ".": [
    "DataViewsController",
    "DataViewsResetController",
    "DataViewsValueController",
    "createColumns",
    "observe",
    "type DataTableColumn",
    "type DataTableSettingsMenu",
    "type DataTableSettingsMenuProps",
    "type DataViews",
    "type DataViewsActionBar",
    "type DataViewsActionBarProps",
    "type DataViewsFilters",
    "type DataViewsFiltersProps",
    "type DataViewsPagination",
    "type DataViewsPaginationProps",
    "type DataViewsProps",
    "type DataViewsQueryBar",
    "type DataViewsQueryBarProps",
    "type DataViewsSavedViews",
    "type DataViewsSavedViewsProps",
    "type DataViewsSearch",
    "type DataViewsSearchProps",
    "type DataViewsSortPanel",
    "type DataViewsSortPanelProps",
    "type DataViewsTable",
    "type DataViewsTableProps",
    "type DeclaredColumns",
    "type DisplayFieldCellProps",
  ],
  "./DataTableSettingsMenu": ["default", "type DataTableSettingsMenuProps"],
  "./DataViews": ["default", "type DataViewsProps"],
  "./DataViewsActionBar": ["default", "type DataViewsActionBarProps"],
  "./DataViewsFilters": ["default", "type DataViewsFiltersProps"],
  "./DataViewsPagination": ["default", "type DataViewsPaginationProps"],
  "./DataViewsQueryBar": ["default", "type DataViewsQueryBarProps"],
  "./DataViewsSavedViews": ["default", "type DataViewsSavedViewsProps"],
  "./DataViewsSearch": ["default", "type DataViewsSearchProps"],
  "./DataViewsSortPanel": ["default", "type DataViewsSortPanelProps"],
  "./DataViewsTable": ["default", "type DataViewsTableProps"],
  "./server": ["connectDataViews"],
  "./virtualization": [
    "type DataTableVirtualization",
    "type VirtualRowsConfig",
    "virtualizeRows",
  ],
};

describe("exports equal the approved lists", () => {
  it("offers the approved entries, and in each the approved names", () => {
    expect(readEntryExports()).toEqual(APPROVED);
  });
});

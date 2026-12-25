import { describe, expect, it } from "vitest";
import { readEntryExports } from "../../../testing/index.js";

/** The approved names of every entry, sorted as the reader sorts them. */
const APPROVED: Readonly<Record<string, readonly string[]>> = {
  ".": [
    "DataTableSettingsMenu",
    "DataViews",
    "DataViewsActionBar",
    "DataViewsFilters",
    "DataViewsPagination",
    "DataViewsQueryBar",
    "DataViewsSavedViews",
    "DataViewsSearch",
    "DataViewsSortPanel",
    "DataViewsTable",
    "createColumns",
    "getDataViews",
    "type DataTableColumn",
    "type DataTableColumnContentProps",
    "type DataTableHeaderProps",
    "type DataTableSettingsMenuProps",
    "type DataViewsActionBarProps",
    "type DataViewsFiltersProps",
    "type DataViewsPaginationProps",
    "type DataViewsProps",
    "type DataViewsQueryBarProps",
    "type DataViewsSavedViewsProps",
    "type DataViewsSearchProps",
    "type DataViewsSortPanelProps",
    "type DataViewsTableProps",
    "type DeclaredColumns",
    "type DisplayFieldCellProps",
    "useDataViewsValue",
    "useReset",
  ],
  "./kit": ["useKitNavigation", "useLoadedSource"],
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

import * as files from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findEntrySource, listEntryExports } from "../../../testing/index.js";

/**
 * What `package.json` offers, by entry: the names of the source barrel that
 * the entry is built from.
 */
function readEntries(): Readonly<Record<string, readonly string[]>> {
  // Resolved from the package root, where the suite runs.
  const manifest: {
    readonly exports: Readonly<Record<string, { readonly types: string }>>;
  } = JSON.parse(files.readFileSync(path.resolve("package.json"), "utf8"));
  return Object.fromEntries(
    Object.entries(manifest.exports).map(([entry, { types }]) => [
      entry,
      listEntryExports(path.resolve(findEntrySource(types))),
    ]),
  );
}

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
    expect(readEntries()).toEqual(APPROVED);
  });
});

import * as files from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listEntryExports } from "../../../testing/index.js";

/**
 * The barrel an entry's declarations are built from: the manifest names what
 * a build writes, and the sources lie beside it, under the same path.
 */
const findBarrel = (types: string): string =>
  path.resolve(
    types.replace("./dist/types/", "./src/").replace(/\.d\.ts$/, ".ts"),
  );

/** What `package.json` offers, by entry: the names of the barrel it names. */
function readEntries(): Readonly<Record<string, readonly string[]>> {
  // Resolved from the package root, where the suite runs.
  const manifest: {
    readonly exports: Readonly<Record<string, { readonly types: string }>>;
  } = JSON.parse(files.readFileSync(path.resolve("package.json"), "utf8"));
  return Object.fromEntries(
    Object.entries(manifest.exports).map(([entry, { types }]) => [
      entry,
      listEntryExports(findBarrel(types)),
    ]),
  );
}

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
    expect(readEntries()).toEqual(APPROVED);
  });
});

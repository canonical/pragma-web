import type { DataViewsTableComponent } from "./types.js";

/**
 * The table: the records of the page in columns, inside a root or over a
 * provider of its own.
 *
 * @throws With neither a provider nor a root; over a provider
 * `createDataViewsProvider` did not build; over columns that `createColumns`
 * did not make, a copy of its list included, or declared for another
 * collection than its provider's; and drawing a column that shows no field
 * and has no cell of its own.
 *
 * @implements ds:apps.pattern.datatable
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare const DataViewsTable: DataViewsTableComponent;

export default DataViewsTable;

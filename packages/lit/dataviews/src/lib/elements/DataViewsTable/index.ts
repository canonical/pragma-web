/**
 * The entry of `<ds-data-views-table>`: importing it registers the element, and
 * types its tag. Its default export is the class. Until it is imported the tag
 * is an unknown element, and draws only what is written inside it.
 *
 * @packageDocumentation
 */

import type DataViewsTable from "./DataViewsTable.js";

export { default } from "./DataViewsTable.js";
export type { DataViewsTableProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-table": DataViewsTable;
  }
}

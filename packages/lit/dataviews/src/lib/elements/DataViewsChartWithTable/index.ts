/**
 * The module of `<ds-data-views-chart-with-table>`, a prototype: importing it
 * registers the element, and types its tag. Its default export is the class.
 * No entry of the package exports it: a story or a test imports it from this
 * folder.
 *
 * @packageDocumentation
 */

import type DataViewsChartWithTable from "./DataViewsChartWithTable.js";

export { default } from "./DataViewsChartWithTable.js";
export type { DataViewsChartWithTableProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-chart-with-table": DataViewsChartWithTable;
  }
}

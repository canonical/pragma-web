import { LitElement } from "lit";
import type { DataViewsTableProps } from "./types.js";

/**
 * The table: the records of the page in columns, inside a root or over a
 * provider of its own. Part `table`, and any part a cell names. To cap its
 * height, the page sets `max-block-size` on it, and the rows scroll inside.
 *
 * @implements ds:apps.pattern.datatable
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsTable extends LitElement {}
interface DataViewsTable extends DataViewsTableProps {}

export default DataViewsTable;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-table": DataViewsTable;
  }
}

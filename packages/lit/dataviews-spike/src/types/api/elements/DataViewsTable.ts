import { LitElement } from "lit";
import type { DataViewsTableProps } from "../types.js";

/**
 * The table, inside a root or over a provider of its own. Part `table`, and
 * any part a cell names. To cap its height, the page sets `max-block-size` on
 * the element, and the rows scroll inside.
 *
 * @implements ds:apps.pattern.datatable
 */
declare class DataViewsTable extends LitElement {}
interface DataViewsTable extends DataViewsTableProps {}
export default DataViewsTable;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-table": DataViewsTable;
  }
}

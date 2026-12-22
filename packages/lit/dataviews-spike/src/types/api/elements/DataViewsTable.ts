import { LitElement } from "lit";
import type { DataViewsTableProps } from "../types.js";

/**
 * The table inside a root. Slot `footer`. Parts `table`, `footer`, and any
 * part a cell names. `--data-table-max-block-size` caps its scroll viewport.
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

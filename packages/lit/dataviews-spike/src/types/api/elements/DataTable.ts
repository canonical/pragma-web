import { LitElement } from "lit";
import type { DataTableProps } from "../types.js";

/**
 * The table over a provider of its own, with its own live region. It never
 * reads a root. Slot, parts and custom property: as `DataViewsTable`.
 *
 * @implements ds:apps.pattern.datatable
 */
declare class DataTable extends LitElement {}
interface DataTable extends DataTableProps {}
export default DataTable;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-table": DataTable;
  }
}

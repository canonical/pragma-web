import { LitElement } from "lit";
import type { DataViewsPaginationProps } from "../types.js";

/**
 * The pagination bar inside a root.
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 */
declare class DataViewsPagination extends LitElement {}
interface DataViewsPagination extends DataViewsPaginationProps {}
export default DataViewsPagination;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-pagination": DataViewsPagination;
  }
}

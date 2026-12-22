import { LitElement } from "lit";
import type { DataViewsPaginationProps } from "../types.js";

/**
 * The pages, beside the table: inside a root or over a provider.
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

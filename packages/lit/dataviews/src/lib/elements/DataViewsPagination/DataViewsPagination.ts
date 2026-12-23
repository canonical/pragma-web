import { LitElement } from "lit";
import type { DataViewsPaginationProps } from "./types.js";

/**
 * The pagination: the page shown, the pages beside it and the page sizes. It is
 * placed beside the table, not in it.
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsPagination extends LitElement {}
interface DataViewsPagination extends DataViewsPaginationProps {}

export default DataViewsPagination;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-pagination": DataViewsPagination;
  }
}

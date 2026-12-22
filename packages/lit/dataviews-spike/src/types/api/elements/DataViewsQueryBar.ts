import { LitElement } from "lit";
import type { DataViewsQueryBarProps } from "../types.js";

/**
 * The query as chips inside a root, with its quick filters and its sheet.
 *
 * @implements ds:global_dataviews.component.query_bar
 */
declare class DataViewsQueryBar extends LitElement {}
interface DataViewsQueryBar extends DataViewsQueryBarProps {}
export default DataViewsQueryBar;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-query-bar": DataViewsQueryBar;
  }
}

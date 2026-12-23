import { LitElement } from "lit";
import type { DataViewsQueryBarProps } from "./types.js";

/**
 * The query bar: the search and the filters as one line of editable clauses.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * @implements ds:global_dataviews.component.query_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsQueryBar extends LitElement {}
interface DataViewsQueryBar extends DataViewsQueryBarProps {}

export default DataViewsQueryBar;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-query-bar": DataViewsQueryBar;
  }
}

import { LitElement } from "lit";
import type { DataViewsSortPanelProps } from "./types.js";

/**
 * The sort panel: every term the rows are ordered by, in order.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * @implements ds:apps.subcomponent.data_views-sort_panel
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsSortPanel extends LitElement {}
interface DataViewsSortPanel extends DataViewsSortPanelProps {}

export default DataViewsSortPanel;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-sort-panel": DataViewsSortPanel;
  }
}

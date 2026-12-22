import { LitElement } from "lit";
import type { DataViewsSortPanelProps } from "../types.js";

/**
 * The ordering's terms inside a root.
 *
 * @implements ds:apps.subcomponent.data_views-sort_panel
 */
declare class DataViewsSortPanel extends LitElement {}
interface DataViewsSortPanel extends DataViewsSortPanelProps {}
export default DataViewsSortPanel;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-sort-panel": DataViewsSortPanel;
  }
}

import { LitElement } from "lit";
import type { DataViewsActionBarProps } from "./types.js";

/**
 * The action bar: how many rows are selected, and the actions over them. Slot
 * `actions`: the actions. Slot `indicator`: what stands in for the count.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * @implements ds:apps.subcomponent.data_table-action_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsActionBar extends LitElement {}
interface DataViewsActionBar extends DataViewsActionBarProps {}

export default DataViewsActionBar;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-action-bar": DataViewsActionBar;
  }
}

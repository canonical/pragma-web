import { LitElement } from "lit";
import type { DataViewsActionBarProps } from "../types.js";

/**
 * The selection's actions inside a root. Slot `actions`: the buttons. Slot
 * `indicator`: replaces the count.
 *
 * @implements ds:apps.subcomponent.data_table-action_bar
 */
declare class DataViewsActionBar extends LitElement {}
interface DataViewsActionBar extends DataViewsActionBarProps {}
export default DataViewsActionBar;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-action-bar": DataViewsActionBar;
  }
}

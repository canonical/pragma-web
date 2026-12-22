import { LitElement } from "lit";
import type { DataViewsProps } from "../types.js";

/**
 * The root. Default slot: the parts and any markup.
 * Draws the slot and the root's one live region.
 *
 * @implements ds:apps.pattern.data_views
 */
declare class DataViews extends LitElement {}
interface DataViews extends DataViewsProps {}
export default DataViews;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views": DataViews;
  }
}

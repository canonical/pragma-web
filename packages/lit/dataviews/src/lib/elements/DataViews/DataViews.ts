import { LitElement } from "lit";
import type { DataViewsProps } from "./types.js";

/**
 * The root: it puts one provider, and the words its parts speak, in their
 * reach. It draws its slot, for the parts and any markup, and one live region.
 *
 * @implements ds:apps.pattern.data_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViews extends LitElement {}
interface DataViews extends DataViewsProps {}

export default DataViews;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views": DataViews;
  }
}

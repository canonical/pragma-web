import { LitElement } from "lit";
import type { DataViewsSavedViewsProps } from "../types.js";

/**
 * The saved views inside a root whose provider has the `views` port.
 *
 * @implements ds:apps.subcomponent.data_views-saved_views
 */
declare class DataViewsSavedViews extends LitElement {}
interface DataViewsSavedViews extends DataViewsSavedViewsProps {}
export default DataViewsSavedViews;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-saved-views": DataViewsSavedViews;
  }
}

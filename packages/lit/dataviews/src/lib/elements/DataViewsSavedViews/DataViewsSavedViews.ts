import { LitElement } from "lit";
import type { DataViewsSavedViewsProps } from "./types.js";

/**
 * The saved views: the ones kept, and saving, renaming and deleting them.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws. Over a provider given no `views` it throws when it
 * draws.
 *
 * @implements ds:apps.subcomponent.data_views-saved_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsSavedViews extends LitElement {}
interface DataViewsSavedViews extends DataViewsSavedViewsProps {}

export default DataViewsSavedViews;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-saved-views": DataViewsSavedViews;
  }
}

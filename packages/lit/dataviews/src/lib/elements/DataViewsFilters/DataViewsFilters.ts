import { LitElement } from "lit";
import type { DataViewsFiltersProps } from "./types.js";

/**
 * The filters: one control per field and operator the source can filter by.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * @implements ds:apps.subcomponent.data_views-filters
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsFilters extends LitElement {}
interface DataViewsFilters extends DataViewsFiltersProps {}

export default DataViewsFilters;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-filters": DataViewsFilters;
  }
}

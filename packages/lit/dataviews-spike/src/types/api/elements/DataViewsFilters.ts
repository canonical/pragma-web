import { LitElement } from "lit";
import type { DataViewsFiltersProps } from "../types.js";

/**
 * The filters inside a root, in one form.
 *
 * @implements ds:apps.subcomponent.data_views-filters
 */
declare class DataViewsFilters extends LitElement {}
interface DataViewsFilters extends DataViewsFiltersProps {}
export default DataViewsFilters;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-filters": DataViewsFilters;
  }
}

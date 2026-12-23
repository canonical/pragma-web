import type { DataViewsFiltersComponent } from "./types.js";

/**
 * The filters: one control per field and operator the source can filter by.
 *
 * @throws Outside a root.
 *
 * @implements ds:apps.subcomponent.data_views-filters
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare const DataViewsFilters: DataViewsFiltersComponent;

export default DataViewsFilters;

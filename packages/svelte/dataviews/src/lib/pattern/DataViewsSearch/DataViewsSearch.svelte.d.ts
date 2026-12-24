import type { DataViewsSearchComponent } from "./types.js";

/**
 * The search: one input over the fields the source searches.
 *
 * @throws Outside a root, or where the root's source declares no search.
 *
 * @implements ds:global.subcomponent.search_input
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare const DataViewsSearch: DataViewsSearchComponent;

export default DataViewsSearch;

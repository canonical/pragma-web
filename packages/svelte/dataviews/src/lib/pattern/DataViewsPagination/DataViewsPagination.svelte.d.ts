import type { DataViewsPaginationComponent } from "./types.js";

/**
 * The pagination: the page shown, the pages beside it and the page sizes.
 *
 * @throws With neither a provider nor a root, or over a provider
 * `createDataViewsProvider` did not build.
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare const DataViewsPagination: DataViewsPaginationComponent;

export default DataViewsPagination;

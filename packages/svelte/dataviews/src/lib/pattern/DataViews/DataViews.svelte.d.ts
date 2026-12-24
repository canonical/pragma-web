import type { DataViewsComponent } from "./types.js";

/**
 * The root: it puts one provider, and the words its parts speak, in their
 * reach. It draws its children and one live region.
 *
 * @throws Over a provider `createDataViewsProvider` did not build, such as the
 * copy `$state` makes of one.
 *
 * @implements ds:apps.pattern.data_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare const DataViews: DataViewsComponent;

export default DataViews;

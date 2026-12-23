import type { DataViewsSavedViewsComponent } from "./types.js";

/**
 * The saved views: the ones kept, and saving, renaming and deleting them.
 *
 * @throws Outside a root, or where the root's provider was given no `views`.
 *
 * @implements ds:apps.subcomponent.data_views-saved_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare const DataViewsSavedViews: DataViewsSavedViewsComponent;

export default DataViewsSavedViews;

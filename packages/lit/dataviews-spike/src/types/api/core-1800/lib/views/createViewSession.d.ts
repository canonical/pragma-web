import type { OwnedSavedViews, SavedViewsConfig } from "./types.js";
/**
 * Create a provider's saved-view session over the view store it was given; the
 * open view's id lives on the host beside the query. Constructing it reads
 * nothing until something observes the views.
 *
 * @note Impure by design: the session holds the open view and its baseline;
 * observing subscribes to the store and the host.
 */
export default function createViewSession(config: SavedViewsConfig): OwnedSavedViews;

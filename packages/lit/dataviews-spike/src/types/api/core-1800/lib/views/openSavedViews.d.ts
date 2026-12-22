import type { OwnedSavedViews, SavedViewsBinding, SavedViewsPort } from "./types.js";
/**
 * Open a provider's session over a saved-views port. Throws for a port
 * `createSavedViews` did not make.
 */
export default function openSavedViews(port: SavedViewsPort, binding: SavedViewsBinding): OwnedSavedViews;

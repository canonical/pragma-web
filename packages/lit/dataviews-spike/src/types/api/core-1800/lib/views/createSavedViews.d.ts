import type { SavedViewsPort, ViewStore } from "./types.js";
/**
 * Create the saved views a provider is given as its `views` port, over the
 * view store that keeps them; a provider given none ships none of them.
 *
 * @note Impure: registers the port in the saved-views registry.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSavedViews(store: ViewStore): SavedViewsPort;

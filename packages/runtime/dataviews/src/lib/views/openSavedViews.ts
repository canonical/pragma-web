import readSavedViewsRegistry from "./readSavedViewsRegistry.js";
import type {
  OwnedSavedViews,
  SavedViewsBinding,
  SavedViewsPort,
} from "./types.js";

/**
 * Open a provider's session over a saved-views port. Throws for a port
 * `createSavedViews` did not make.
 */
export default function openSavedViews(
  port: SavedViewsPort,
  binding: SavedViewsBinding,
): OwnedSavedViews {
  const open = readSavedViewsRegistry().get(port);
  if (open === undefined) {
    throw new Error("the views port must come from createSavedViews");
  }
  return open(binding);
}

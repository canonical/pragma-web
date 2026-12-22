import type { OwnedPresentation, PresentationConfig } from "./types.js";
/**
 * Create a provider's presentation: the open view's saved arrangement
 * under your changes to it, or your default arrangement with none open,
 * read from the persistor and written behind.
 *
 * @note Impure by design: the presentation holds the layers and the changes
 * gathering to be written; observing subscribes to the persistor.
 */
export default function createPresentation(config?: PresentationConfig): OwnedPresentation;

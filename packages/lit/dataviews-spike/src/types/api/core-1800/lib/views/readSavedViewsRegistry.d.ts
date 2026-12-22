import type { SavedViewsOpener } from "./types.js";
/**
 * Read the registry pairing each saved-views port with its opener: the
 * same map on every call.
 *
 * @note Impure: the registry is module state that `createSavedViews`
 * writes.
 */
export default function readSavedViewsRegistry(): WeakMap<object, SavedViewsOpener>;

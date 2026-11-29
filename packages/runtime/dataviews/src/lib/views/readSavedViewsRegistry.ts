import type { SavedViewsOpener } from "./types.js";

/**
 * The registry pairing each saved-views port with what opens it. Held
 * weakly, and keyed by the port object, so a structural copy finds
 * nothing. A `WeakMap` cannot be frozen, so it lives here rather than
 * among the constants.
 */
const OPENERS = new WeakMap<object, SavedViewsOpener>();

/**
 * Read the registry pairing each saved-views port with its opener: the
 * same map on every call.
 *
 * @note Impure: the registry is module state that `createSavedViews`
 * writes.
 */
export default function readSavedViewsRegistry(): WeakMap<
  object,
  SavedViewsOpener
> {
  return OPENERS;
}

/**
 * A part's focus in the page: moved where a machine asks, told to it, and
 * whether Tab reaches anything there. The one entry that reads the DOM, and
 * only once called, so a server may import it.
 */

export { default as moveFocus } from "./moveFocus.js";
export type {
  FocusListener,
  MoveFocusOptions,
  WatchFocusOptions,
} from "./types.js";
export { default as watchFocus } from "./watchFocus.js";
export { default as watchTabStops } from "./watchTabStops.js";

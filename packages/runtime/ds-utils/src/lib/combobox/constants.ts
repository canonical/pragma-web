import type { ComboboxState } from "./types.js";

/**
 * A combobox with its list closed: where every combobox starts.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export const CLOSED_COMBOBOX: ComboboxState = Object.freeze({
  isOpen: false,
  activeId: null,
});

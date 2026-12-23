import { DEFAULT_COMBOBOX_POPOVER_MESSAGES } from "../ComboboxPopover/index.js";
import type { ComboboxInputMessages } from "./types.js";

/** Default English copy for ComboboxInput chips and popover controls. */
export const DEFAULT_COMBOBOX_INPUT_MESSAGES: Required<ComboboxInputMessages> =
  {
    ...DEFAULT_COMBOBOX_POPOVER_MESSAGES,
    removeChip: (label) => `Remove ${label}`,
    optionCount: (count) => (count === 1 ? "1 option" : `${count} options`),
    loading: "Loading options",
  };

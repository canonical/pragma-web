import { DEFAULT_COMBOBOX_POPOVER_MESSAGES } from "../ComboboxPopover/index.js";
import type { ComboboxInputMessages } from "./types.js";

/** Number of options skipped by PageUp / PageDown keyboard navigation. */
export const PAGE_STEP = 10;

/** Default English copy for ComboboxInput chips and popover controls. */
export const DEFAULT_COMBOBOX_INPUT_MESSAGES: Required<ComboboxInputMessages> =
  {
    ...DEFAULT_COMBOBOX_POPOVER_MESSAGES,
    removeChip: (label) => `Remove ${label}`,
  };

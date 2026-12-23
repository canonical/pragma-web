import type { ComboboxPopoverMessages } from "./types.js";

/** Default English copy for ComboboxPopover controls and empty state. */
export const DEFAULT_COMBOBOX_POPOVER_MESSAGES: Required<ComboboxPopoverMessages> =
  {
    emptyState: "No matching options",
    selectAll: "Select all",
    clear: "Clear",
    reset: "Reset",
    expandGroup: (groupLabel) => `Expand ${groupLabel}`,
    collapseGroup: (groupLabel) => `Collapse ${groupLabel}`,
    selectGroup: (groupLabel, partial) =>
      partial
        ? `Select all in ${groupLabel}, ${partial.selectedCount} of ${partial.optionCount} selected`
        : `Select all in ${groupLabel}`,
  };

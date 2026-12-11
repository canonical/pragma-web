import type { ButtonProps } from "@canonical/svelte-ds-global";

export interface MultiSelectOption {
  /** Unique within this MultiSelect. */
  value: string;
  label: string;
  /** Number of items represented by this option, when known. */
  count?: number;
}

export interface MultiSelectProps
  extends Omit<
    ButtonProps,
    | "aria-controls"
    | "aria-expanded"
    | "aria-haspopup"
    | "aria-label"
    | "aria-labelledby"
    | "children"
    | "onchange"
    | "popovertarget"
    | "popovertargetaction"
    | "type"
    | "value"
  > {
  /** Visible label for the control. */
  label: string;
  /** Summary shown when there is no selection. */
  allLabel?: string;
  /** Accessible name and placeholder of the search input. */
  searchLabel?: string;
  /** Label for the button that clears all choices in this filter. */
  clearLabel?: string;
  /** Announcement after the user clears the draft selection. */
  selectionClearedLabel?: string;
  /** Panel description explaining how to reach, navigate and toggle choices. */
  keyboardInstructions?: string;
  /** Message shown when there are no options matching the search. */
  noMatchesLabel?: string;
  /** Formats the announcement of how many options match, including its plural form. */
  resultCountLabel?: (count: number) => string;
  /** Formats the summary when several options are selected. */
  selectedCountLabel?: (count: number) => string;
  /** Accessible description of an option's count. Defaults to "1 item" or "N items". */
  optionCountLabel?: (count: number) => string;
  options: readonly MultiSelectOption[];
  /** Selected values, controlled by the consumer. */
  selected: readonly string[];
  /** Called once when the panel closes, if the selection changed. */
  onchange: (selected: string[]) => void;
}

import type { QueryInputOption } from "../types.js";

/** The suggestions' props: the list state, and what it shows. */
export type SuggestionsProps = {
  /** Whether the suggestions show. */
  isOpen: boolean;
  /** The CSS anchor name the focused entry carries. */
  anchorName: string;
  /** The footer hint's id. */
  footerId: string;
  /** The listbox's id. */
  listboxId: string;
  /** The element id of an option, from the option's own. */
  readOptionId: (optionId: string) => string;
  /** The listbox's accessible name. */
  label: string;
  /** The options, in order. */
  options: readonly QueryInputOption[];
  /** The id of the option highlighted. */
  highlighted?: string | undefined;
  /** Called with an option's id when it is pressed. */
  onOptionSelect?: ((optionId: string) => void) | undefined;
  /** Called with the option the pointer moves over, or undefined. */
  onHighlightChange?: ((optionId: string | undefined) => void) | undefined;
  /** Shows the spinner. */
  loading: boolean;
  /** Shown when there are no options. */
  emptyText?: string | undefined;
  /** A hint at the foot of the list. */
  footer?: string | undefined;
};

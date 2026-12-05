import type { FocusEvent, RefObject } from "react";
import type {
  EntryKind,
  GetEntryProps,
  GetItemProps,
  GetMenuProps,
  QueryInputOption,
} from "../../types.js";

/** What {@link useSuggestions} takes. */
export type UseSuggestionsProps = readonly [
  suggestions: QueryInputOption[],
  value: string,
  isMounted: boolean,
  baseId: string,
  rootRef: RefObject<HTMLElement | null>,
  options?: {
    /** Whether the suggestions are loading. */
    loading?: boolean | undefined;
    /** Whether there is text to show when nothing matches. */
    hasEmptyText?: boolean | undefined;
    /** Whether there is a footer hint. */
    hasFooter?: boolean | undefined;
    /** Whether the field is disabled. */
    disabled?: boolean | undefined;
    /** Called with an option's id when it is chosen. */
    onOptionSelect?: ((optionId: string) => void) | undefined;
    /** Called with the highlighted option's id, or undefined, as it changes. */
    onHighlightChange?: ((optionId: string | undefined) => void) | undefined;
  },
];

/** What {@link useSuggestions} returns. */
export type UseSuggestionsResult = {
  /** Whether the suggestions show. */
  isOpen: boolean;
  /** Whether an entry has focus. */
  hasFocus: boolean;
  /** The entry that has focus, or null. */
  focusedEntry: EntryKind | null;
  /** The highlighted option's index, or -1. */
  highlightedIndex: number;
  /** The footer hint's id. */
  footerId: string;
  /** The CSS anchor name the focused entry carries. */
  anchorName: string;
  /** downshift's listbox props. */
  getMenuProps: GetMenuProps;
  /** downshift's option props. */
  getItemProps: GetItemProps;
  /** Closes the list when focus lands in the field outside the entries. */
  closeOnFocusElsewhere: (event: FocusEvent<HTMLElement>) => void;
  /**
   * Merges the combobox props into an entry input's own: downshift's for
   * the entry that has focus, a collapsed combobox for the other.
   */
  getEntryProps: GetEntryProps;
};

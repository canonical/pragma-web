import type { RefObject } from "react";
import type { QueryInputOption } from "../types.js";
import type { UseSuggestionsResult } from "./hooks/index.js";

/** The engine's props: what the suggestions take, and where they report. */
export type SuggestionsEngineProps = {
  /** The options, in order. */
  options: QueryInputOption[];
  /** The entry's text. */
  value: string;
  /** QueryInput's id, which the list's ids derive from. */
  baseId: string;
  /** QueryInput's root. */
  rootRef: RefObject<HTMLElement | null>;
  /** QueryInput's own entry. */
  entryRef: RefObject<HTMLInputElement | null>;
  /** The listbox's accessible name. */
  label: string;
  /** Shows the spinner. */
  loading: boolean;
  /** Shown when there are no options. */
  emptyText?: string | undefined;
  /** A hint at the foot of the list. */
  footer?: string | undefined;
  /** Whether the field is disabled. */
  disabled: boolean;
  /** Called with an option's id when it is chosen. */
  onOptionSelect?: ((optionId: string) => void) | undefined;
  /** Called with the highlighted option's id, or undefined, as it changes. */
  onHighlightChange?: ((optionId: string | undefined) => void) | undefined;
  /** Hears the combobox's state each time it changes, and null as it goes. */
  onReady: (suggestions: UseSuggestionsResult | null) => void;
};

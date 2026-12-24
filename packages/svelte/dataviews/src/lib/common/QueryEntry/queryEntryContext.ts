import { createContext } from "svelte";
import type { HTMLInputAttributes } from "svelte/elements";

/**
 * What a combobox host, such as a query input with suggestions, shares with
 * the entry of a chip inside it, as `[get, set, has]`. Outside one, an entry
 * is a plain text input.
 */
const queryEntryContext = createContext<{
  /**
   * Merges the host's combobox attributes, such as its role, its listbox and
   * its key handling, into the entry's own, and answers what the input takes.
   */
  readonly getInputProps: (props: HTMLInputAttributes) => HTMLInputAttributes;
}>();

export default queryEntryContext;

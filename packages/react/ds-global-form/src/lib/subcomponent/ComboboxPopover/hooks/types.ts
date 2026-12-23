import type { UseComboboxResult } from "@canonical/react-hooks";
import type { ComboboxEntry, ComboboxItem } from "../types.js";

export type UseComboboxEntriesProps<Value extends string> = [
  /** The options and groups that show. */
  items: readonly ComboboxItem<Value>[],
  /** The options selected. */
  selectedValues: readonly Value[],
  /** Called with the next selection once an option or a group is chosen. */
  onSelectedValuesChange: (values: Value[]) => void,
  config?: {
    /** Whether several options can be selected. */
    multiple?: boolean;
    /** Whether text filters the items: a group then shows all it has. */
    isFiltered?: boolean;
  },
];

export type UseComboboxEntriesResult<Value extends string> = {
  /** The combobox of the text field and the list. */
  combobox: UseComboboxResult<ComboboxEntry<Value>>;
  /** The keys of the folded groups, or undefined where groups cannot fold. */
  foldedGroups: ReadonlySet<string> | undefined;
};

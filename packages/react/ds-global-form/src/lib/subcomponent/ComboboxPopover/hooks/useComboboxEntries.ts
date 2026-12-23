import { useCombobox } from "@canonical/react-hooks";
import { useState } from "react";
import {
  findSelectedEntryIds,
  getComboboxGroupKey,
  isComboboxOptionGroup,
  listComboboxEntries,
  toggleGroupSelection,
  toggleOptionSelection,
} from "../utils/index.js";
import type {
  UseComboboxEntriesProps,
  UseComboboxEntriesResult,
} from "./types.js";

/**
 * Make a combobox of options in groups that fold.
 *
 * A group's header stands in the list as options of its own: one folds the
 * group, and one selects it as a whole where several options can be selected.
 * The first Down passes over both, to an option. The options of a folded group
 * are not in the list, so no key reaches them.
 * While text filters the items every group is unfolded and none can fold, so
 * that the first key goes to the first match.
 *
 * @param props - The items, the selection as it is, the function called with
 *   the next one, and optionally whether it can hold several options and
 *   whether text filters the items
 * @returns The combobox, and which groups are folded
 */
export default function useComboboxEntries<Value extends string>(
  ...[
    items,
    selectedValues,
    onSelectedValuesChange,
    { multiple = false, isFiltered = false } = {},
  ]: UseComboboxEntriesProps<Value>
): UseComboboxEntriesResult<Value> {
  // Whether each group is folded, for those folded or unfolded since the start.
  const [foldChanges, setFoldChanges] = useState<ReadonlyMap<string, boolean>>(
    new Map(),
  );
  const foldedGroups = isFiltered
    ? undefined
    : new Set(
        items
          .filter(isComboboxOptionGroup)
          .filter(
            (group) =>
              foldChanges.get(getComboboxGroupKey(group)) ??
              group.defaultExpanded === false,
          )
          .map(getComboboxGroupKey),
      );

  const entries = listComboboxEntries(items, multiple, foldedGroups);
  const combobox = useCombobox(
    entries,
    (entry) => {
      if ("group" in entry && entry.action === "fold") {
        const key = getComboboxGroupKey(entry.group);
        const isFolded = foldedGroups?.has(key) ?? false;
        setFoldChanges(new Map(foldChanges).set(key, !isFolded));
        return;
      }
      onSelectedValuesChange(
        "group" in entry
          ? toggleGroupSelection(selectedValues, entry.group)
          : toggleOptionSelection(selectedValues, entry.option.value, multiple),
      );
    },
    {
      selected: findSelectedEntryIds(entries, selectedValues),
      isMultiple: multiple,
    },
  );

  return { combobox, foldedGroups };
}

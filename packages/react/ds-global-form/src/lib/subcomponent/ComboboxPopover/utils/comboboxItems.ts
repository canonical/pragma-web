import type {
  ComboboxEntry,
  ComboboxGroupSelectionState,
  ComboboxItem,
  ComboboxOption,
  ComboboxOptionGroup,
} from "../types.js";

/** Returns whether a ComboboxItem is a category group rather than a standalone option. */
export function isComboboxOptionGroup<Value extends string = string>(
  item: ComboboxItem<Value>,
): item is ComboboxOptionGroup<Value> {
  return "options" in item;
}

/** Returns the stable key for a category group. */
export function getComboboxGroupKey<Value extends string = string>(
  group: ComboboxOptionGroup<Value>,
): string {
  return group.id ?? group.label;
}

/** Default case-insensitive substring match against an option's label. */
export function matchComboboxOption<Value extends string = string>(
  option: ComboboxOption<Value>,
  query: string,
): boolean {
  const normalized = query.trim().toLowerCase();
  if (normalized === "") {
    return true;
  }
  return option.label.toLowerCase().includes(normalized);
}

/**
 * Filters standalone options and category groups by a search query. Groups with
 * no matching options are omitted; matching groups keep only their matching
 * options, and cannot be selected as a whole, since they no longer are one.
 */
export function filterComboboxItems<Value extends string = string>(
  items: readonly ComboboxItem<Value>[],
  query: string,
  predicate: (
    option: ComboboxOption<Value>,
    query: string,
  ) => boolean = matchComboboxOption,
): ComboboxItem<Value>[] {
  const trimmed = query.trim();
  if (trimmed === "") {
    return [...items];
  }

  const filtered: ComboboxItem<Value>[] = [];
  for (const item of items) {
    if (isComboboxOptionGroup(item)) {
      const matchingOptions = item.options.filter((option) =>
        predicate(option, trimmed),
      );
      if (matchingOptions.length > 0) {
        filtered.push({ ...item, selectable: false, options: matchingOptions });
      }
    } else if (predicate(item, trimmed)) {
      filtered.push(item);
    }
  }
  return filtered;
}

/**
 * Flattens all options from a mixed list of standalone options and category
 * groups in render order. Options inside a disabled group inherit `disabled`.
 */
export function flattenComboboxOptions<Value extends string = string>(
  items: readonly ComboboxItem<Value>[],
): ComboboxOption<Value>[] {
  const result: ComboboxOption<Value>[] = [];
  for (const item of items) {
    if (isComboboxOptionGroup(item)) {
      for (const option of item.options) {
        result.push(item.disabled ? { ...option, disabled: true } : option);
      }
    } else {
      result.push(item);
    }
  }
  return result;
}

/**
 * Lists what the keys and the pointer reach as `useCombobox` takes it, in
 * render order. An entry's id holds its group's key, since a value can stand in
 * several groups. A folded group gives only its header.
 *
 * @param foldedGroups - The keys of the folded groups, or undefined where the
 *   groups cannot fold, as while text filters them
 */
export function listComboboxEntries<Value extends string = string>(
  items: readonly ComboboxItem<Value>[],
  multiple: boolean,
  foldedGroups: ReadonlySet<string> | undefined,
): ComboboxEntry<Value>[] {
  return items.flatMap((item): ComboboxEntry<Value>[] => {
    const group = isComboboxOptionGroup(item) ? item : null;
    const groupKey = group && getComboboxGroupKey(group);
    const entries: ComboboxEntry<Value>[] = [];
    if (group && foldedGroups) {
      entries.push({
        id: JSON.stringify(["fold", groupKey]),
        disabled: group.disabled,
        isAction: true,
        group,
        action: "fold",
      });
    }
    if (group && multiple && group.selectable !== false) {
      entries.push({
        id: JSON.stringify(["select", groupKey]),
        disabled: flattenComboboxOptions([group]).every(
          (option) => option.disabled,
        ),
        isAction: true,
        group,
        action: "select",
      });
    }
    if (groupKey !== null && foldedGroups?.has(groupKey)) {
      return entries;
    }
    const options = flattenComboboxOptions([item]).map((option) => ({
      id: JSON.stringify(["option", groupKey, option.value]),
      disabled: option.disabled,
      option,
    }));
    return [...entries, ...options];
  });
}

/**
 * Finds the ids of the entries that read as selected: the selected options, and
 * the option that selects a whole group once all it can select is.
 */
export function findSelectedEntryIds<Value extends string = string>(
  entries: readonly ComboboxEntry<Value>[],
  selectedValues: readonly Value[],
): Set<string> {
  const selectedSet = new Set(selectedValues);
  const isSelected = (entry: ComboboxEntry<Value>): boolean =>
    "option" in entry
      ? selectedSet.has(entry.option.value)
      : entry.action === "select" &&
        getGroupSelectionState(entry.group, selectedSet).state === "checked";
  return new Set(entries.filter(isSelected).map(({ id }) => id));
}

/** Computes the checked / indeterminate / unchecked state of a category group. */
export function getGroupSelectionState<Value extends string = string>(
  group: ComboboxOptionGroup<Value>,
  selectedSet: ReadonlySet<string>,
): {
  state: ComboboxGroupSelectionState;
  selectedCount: number;
  enabledCount: number;
} {
  let selectedCount = 0;
  let enabledCount = 0;
  let selectedEnabledCount = 0;

  for (const option of group.options) {
    const isSelected = selectedSet.has(option.value);
    if (isSelected) {
      selectedCount += 1;
    }
    if (!group.disabled && !option.disabled) {
      enabledCount += 1;
      if (isSelected) {
        selectedEnabledCount += 1;
      }
    }
  }

  if (enabledCount === 0) {
    if (selectedCount === 0) {
      return { state: "unchecked", selectedCount, enabledCount };
    }
    return {
      state:
        selectedCount === group.options.length ? "checked" : "indeterminate",
      selectedCount,
      enabledCount,
    };
  }

  if (selectedEnabledCount === 0) {
    return { state: "unchecked", selectedCount, enabledCount };
  }
  if (selectedEnabledCount === enabledCount) {
    return { state: "checked", selectedCount, enabledCount };
  }
  return { state: "indeterminate", selectedCount, enabledCount };
}

/** Computes the next selection when a single option is toggled or chosen. */
export function toggleOptionSelection<Value extends string = string>(
  currentValues: readonly Value[],
  value: Value,
  multiple: boolean,
): Value[] {
  if (!multiple) {
    return [value];
  }
  if (currentValues.includes(value)) {
    return currentValues.filter((entry) => entry !== value);
  }
  return [...currentValues, value];
}

/**
 * Computes the next selection when a category group's checkbox is toggled.
 * If all enabled options in the group are already selected, deselects them;
 * otherwise selects every enabled option in the group.
 */
export function toggleGroupSelection<Value extends string = string>(
  currentValues: readonly Value[],
  group: ComboboxOptionGroup<Value>,
): Value[] {
  if (group.disabled) {
    return [...currentValues];
  }
  const enabledValues = group.options
    .filter((option) => !option.disabled)
    .map((option) => option.value);

  if (enabledValues.length === 0) {
    return [...currentValues];
  }

  const selectedSet = new Set(currentValues);
  const allEnabledSelected = enabledValues.every((value) =>
    selectedSet.has(value),
  );

  if (allEnabledSelected) {
    const removeSet = new Set(enabledValues);
    return currentValues.filter((value) => !removeSet.has(value));
  }

  const next = [...currentValues];
  for (const value of enabledValues) {
    if (!selectedSet.has(value)) {
      next.push(value);
      selectedSet.add(value);
    }
  }
  return next;
}

/** Adds every enabled option in `items` to the current selection. */
export function selectAllOptions<Value extends string = string>(
  currentValues: readonly Value[],
  items: readonly ComboboxItem<Value>[],
): Value[] {
  const selectedSet = new Set(currentValues);
  const next = [...currentValues];
  for (const option of flattenComboboxOptions(items)) {
    if (!option.disabled && !selectedSet.has(option.value)) {
      next.push(option.value);
      selectedSet.add(option.value);
    }
  }
  return next;
}

/**
 * Removes all enabled option values from the current selection while preserving
 * any disabled pre-selected values that cannot be changed by the user.
 */
export function clearSelectableOptions<Value extends string = string>(
  currentValues: readonly Value[],
  items: readonly ComboboxItem<Value>[],
): Value[] {
  const disabledValues = new Set<string>();
  for (const option of flattenComboboxOptions(items)) {
    if (option.disabled) {
      disabledValues.add(option.value);
    }
  }
  return currentValues.filter((value) => disabledValues.has(value));
}

/** Returns whether two value arrays contain the exact same set of values. */
export function areValueSetsEqual(
  left: readonly string[],
  right: readonly string[],
): boolean {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  if (leftSet.size !== rightSet.size) {
    return false;
  }
  for (const value of leftSet) {
    if (!rightSet.has(value)) {
      return false;
    }
  }
  return true;
}

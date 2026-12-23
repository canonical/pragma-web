import type {
  ComboboxGroupSelectionState,
  ComboboxItem,
  ComboboxOption,
  ComboboxOptionGroup,
} from "../types.js";

/** A renderable chunk inside a grouped popover list. */
export type GroupedListSection<Value extends string = string> =
  | {
      kind: "group";
      group: ComboboxOptionGroup<Value>;
      index: number;
      key: string;
    }
  | { kind: "ungrouped"; options: ComboboxOption<Value>[]; key: string };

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

/**
 * Produces a deterministic, collision-free HTML ID for an option within a list,
 * suitable for `aria-activedescendant` coordination between a host input and
 * the popover list.
 */
export function getComboboxOptionId(listId: string, value: string): string {
  const escaped = value.replace(/[^a-zA-Z0-9-]/g, (char) => {
    if (char === "_") {
      return "__";
    }
    return `_${char.charCodeAt(0).toString(16)}_`;
  });
  return `${listId}-option-${escaped}`;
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
 * options.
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
        filtered.push({ ...item, options: matchingOptions });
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
 * Partitions a mixed list of groups and standalone options into alternating
 * group entries and contiguous ungrouped option chunks.
 */
export function partitionGroupedItems<Value extends string = string>(
  items: readonly ComboboxItem<Value>[],
): GroupedListSection<Value>[] {
  const sections: GroupedListSection<Value>[] = [];
  let ungroupedBuffer: ComboboxOption<Value>[] = [];
  let ungroupedChunk = 0;

  const flushUngrouped = () => {
    if (ungroupedBuffer.length === 0) {
      return;
    }
    sections.push({
      kind: "ungrouped",
      options: ungroupedBuffer,
      key: `ungrouped-${ungroupedChunk}`,
    });
    ungroupedBuffer = [];
    ungroupedChunk += 1;
  };

  items.forEach((item, index) => {
    if (isComboboxOptionGroup(item)) {
      flushUngrouped();
      sections.push({
        kind: "group",
        group: item,
        index,
        key: getComboboxGroupKey(item),
      });
    } else {
      ungroupedBuffer.push(item);
    }
  });
  flushUngrouped();

  return sections;
}

/**
 * Collects currently visible enabled options in keyboard navigation order.
 * Options inside a collapsed group are excluded unless `forceExpandAll` is true
 * (for example while a search query is active).
 */
export function collectNavigableOptions<Value extends string = string>(
  items: readonly ComboboxItem<Value>[],
  expandedGroups: ReadonlySet<string>,
  forceExpandAll = false,
): ComboboxOption<Value>[] {
  const result: ComboboxOption<Value>[] = [];
  for (const item of items) {
    if (isComboboxOptionGroup(item)) {
      if (item.disabled) {
        continue;
      }
      const groupKey = getComboboxGroupKey(item);
      if (!forceExpandAll && !expandedGroups.has(groupKey)) {
        continue;
      }
      for (const option of item.options) {
        if (!option.disabled) {
          result.push(option);
        }
      }
    } else if (!item.disabled) {
      result.push(item);
    }
  }
  return result;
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

import { describe, expect, it } from "vitest";
import type { ComboboxItem, ComboboxOptionGroup } from "../types.js";
import {
  areValueSetsEqual,
  clearSelectableOptions,
  collectNavigableOptions,
  filterComboboxItems,
  flattenComboboxOptions,
  getComboboxGroupKey,
  getComboboxOptionId,
  getGroupSelectionState,
  isComboboxOptionGroup,
  matchComboboxOption,
  partitionGroupedItems,
  selectAllOptions,
  toggleGroupSelection,
  toggleOptionSelection,
} from "./index.js";

const sampleGroup: ComboboxOptionGroup = {
  id: "g-1",
  label: "Fruits",
  options: [
    { value: "apple", label: "Apple", count: 5 },
    { value: "banana", label: "Banana", count: 3 },
    { value: "cherry", label: "Cherry", disabled: true },
  ],
};

const disabledGroup: ComboboxOptionGroup = {
  label: "Archived",
  disabled: true,
  defaultExpanded: false,
  options: [
    { value: "old-1", label: "Old One" },
    { value: "old-2", label: "Old Two" },
  ],
};

const mixedItems: ComboboxItem[] = [
  sampleGroup,
  disabledGroup,
  { value: "standalone", label: "Standalone" },
  { value: "standalone-disabled", label: "Unavailable", disabled: true },
];

describe("comboboxItems utilities", () => {
  it("identifies option groups and computes stable group keys", () => {
    expect(isComboboxOptionGroup(sampleGroup)).toBe(true);
    expect(isComboboxOptionGroup({ value: "a", label: "A" })).toBe(false);
    expect(getComboboxGroupKey(sampleGroup)).toBe("g-1");
    expect(getComboboxGroupKey(disabledGroup)).toBe("Archived");
  });

  it("builds deterministic, collision-free option IDs", () => {
    const idA = getComboboxOptionId("list", "foo_bar");
    const idB = getComboboxOptionId("list", "foo/bar");
    expect(idA).not.toBe(idB);
    expect(getComboboxOptionId("list", "simple-1")).toBe(
      "list-option-simple-1",
    );
  });

  it("matches options case-insensitively and returns true for blank queries", () => {
    const option = { value: "apple", label: "Honeycrisp Apple" };
    expect(matchComboboxOption(option, "")).toBe(true);
    expect(matchComboboxOption(option, "   ")).toBe(true);
    expect(matchComboboxOption(option, "CRISP")).toBe(true);
    expect(matchComboboxOption(option, "pear")).toBe(false);
  });

  it("filters standalone options and groups, omitting empty groups", () => {
    expect(filterComboboxItems(mixedItems, "")).toEqual(mixedItems);

    const byApple = filterComboboxItems(mixedItems, "apple");
    expect(byApple).toHaveLength(1);
    expect(isComboboxOptionGroup(byApple[0])).toBe(true);
    if (isComboboxOptionGroup(byApple[0])) {
      expect(byApple[0].options.map((o) => o.value)).toEqual(["apple"]);
    }

    const byStand = filterComboboxItems(mixedItems, "stand");
    expect(byStand).toEqual([{ value: "standalone", label: "Standalone" }]);

    const byCustom = filterComboboxItems(
      mixedItems,
      "old-2",
      (option, query) => option.value === query,
    );
    expect(byCustom).toHaveLength(1);
  });

  it("flattens options in order and propagates group disabled state", () => {
    const flat = flattenComboboxOptions(mixedItems);
    expect(flat.map((o) => o.value)).toEqual([
      "apple",
      "banana",
      "cherry",
      "old-1",
      "old-2",
      "standalone",
      "standalone-disabled",
    ]);
    expect(flat.find((o) => o.value === "old-1")?.disabled).toBe(true);
    expect(flat.find((o) => o.value === "apple")?.disabled).toBeUndefined();
  });

  it("partitions mixed groups and ungrouped options into contiguous sections", () => {
    const sections = partitionGroupedItems([
      { value: "first", label: "First" },
      sampleGroup,
      { value: "mid-1", label: "Mid 1" },
      { value: "mid-2", label: "Mid 2" },
      disabledGroup,
    ]);
    expect(sections.map((s) => s.kind)).toEqual([
      "ungrouped",
      "group",
      "ungrouped",
      "group",
    ]);
    expect(sections[0]).toEqual({
      kind: "ungrouped",
      options: [{ value: "first", label: "First" }],
      key: "ungrouped-0",
    });
    expect(sections[2]).toEqual({
      kind: "ungrouped",
      options: [
        { value: "mid-1", label: "Mid 1" },
        { value: "mid-2", label: "Mid 2" },
      ],
      key: "ungrouped-1",
    });
  });

  it("collects navigable enabled options respecting collapsed groups and forceExpandAll", () => {
    const collapsedItems: ComboboxItem[] = [
      { ...sampleGroup, defaultExpanded: false },
      disabledGroup,
      { value: "standalone", label: "Standalone" },
      { value: "standalone-disabled", label: "Unavailable", disabled: true },
    ];
    expect(
      collectNavigableOptions(collapsedItems, new Set()).map((o) => o.value),
    ).toEqual(["standalone"]);

    expect(
      collectNavigableOptions(collapsedItems, new Set(["g-1"])).map(
        (o) => o.value,
      ),
    ).toEqual(["apple", "banana", "standalone"]);

    expect(
      collectNavigableOptions(collapsedItems, new Set(), true).map(
        (o) => o.value,
      ),
    ).toEqual(["apple", "banana", "standalone"]);
  });

  it("computes tri-state group selection for enabled and disabled groups", () => {
    expect(getGroupSelectionState(sampleGroup, new Set())).toEqual({
      state: "unchecked",
      selectedCount: 0,
      enabledCount: 2,
    });
    expect(getGroupSelectionState(sampleGroup, new Set(["apple"]))).toEqual({
      state: "indeterminate",
      selectedCount: 1,
      enabledCount: 2,
    });
    expect(
      getGroupSelectionState(sampleGroup, new Set(["apple", "banana"])),
    ).toEqual({
      state: "checked",
      selectedCount: 2,
      enabledCount: 2,
    });
    expect(getGroupSelectionState(disabledGroup, new Set())).toEqual({
      state: "unchecked",
      selectedCount: 0,
      enabledCount: 0,
    });
    expect(getGroupSelectionState(disabledGroup, new Set(["old-1"]))).toEqual({
      state: "indeterminate",
      selectedCount: 1,
      enabledCount: 0,
    });
    expect(
      getGroupSelectionState(disabledGroup, new Set(["old-1", "old-2"])),
    ).toEqual({
      state: "checked",
      selectedCount: 2,
      enabledCount: 0,
    });
  });

  it("toggles single and multi-select option selections", () => {
    expect(toggleOptionSelection(["apple"], "banana", false)).toEqual([
      "banana",
    ]);
    expect(toggleOptionSelection(["apple"], "banana", true)).toEqual([
      "apple",
      "banana",
    ]);
    expect(toggleOptionSelection(["apple", "banana"], "apple", true)).toEqual([
      "banana",
    ]);
  });

  it("toggles group selections while respecting disabled groups and disabled options", () => {
    expect(toggleGroupSelection(["apple"], disabledGroup)).toEqual(["apple"]);

    const allDisabledOptionsGroup: ComboboxOptionGroup = {
      id: "all-disabled",
      label: "All disabled",
      options: [{ value: "x", label: "X", disabled: true }],
    };
    expect(toggleGroupSelection([], allDisabledOptionsGroup)).toEqual([]);

    expect(toggleGroupSelection(["standalone"], sampleGroup)).toEqual([
      "standalone",
      "apple",
      "banana",
    ]);
    expect(toggleGroupSelection(["apple"], sampleGroup)).toEqual([
      "apple",
      "banana",
    ]);
    expect(
      toggleGroupSelection(["standalone", "apple", "banana"], sampleGroup),
    ).toEqual(["standalone"]);
  });

  it("selects all enabled options and clears only selectable options", () => {
    expect(selectAllOptions(["apple", "old-1"], mixedItems)).toEqual([
      "apple",
      "old-1",
      "banana",
      "standalone",
    ]);
    expect(
      clearSelectableOptions(["apple", "old-1", "standalone"], mixedItems),
    ).toEqual(["old-1"]);
  });

  it("compares value arrays as sets regardless of ordering or duplicates", () => {
    expect(areValueSetsEqual(["a", "b"], ["b", "a"])).toBe(true);
    expect(areValueSetsEqual(["a", "b"], ["a"])).toBe(false);
    expect(areValueSetsEqual(["a", "b"], ["a", "c"])).toBe(false);
  });
});

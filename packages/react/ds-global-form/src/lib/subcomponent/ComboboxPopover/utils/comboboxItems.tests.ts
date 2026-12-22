import { describe, expect, it } from "vitest";
import type { ComboboxItem, ComboboxOptionGroup } from "../types.js";
import {
  areValueSetsEqual,
  clearSelectableOptions,
  collectNavigableOptions,
  createInitialExpandedGroups,
  filterComboboxItems,
  flattenComboboxOptions,
  getComboboxGroupKey,
  getComboboxOptionId,
  getGroupSelectionState,
  isComboboxOptionGroup,
  matchComboboxOption,
  selectAllOptions,
  toggleGroupSelection,
  toggleOptionSelection,
} from "./comboboxItems.js";

const sampleGroup: ComboboxOptionGroup = {
  id: "cloud",
  label: "Cloud",
  options: [
    { value: "aws", label: "Amazon Web Services", count: 20 },
    { value: "gcp", label: "Google Cloud", count: 10 },
    { value: "azure", label: "Microsoft Azure", disabled: true, count: 5 },
  ],
};

const mixedItems: ComboboxItem[] = [
  {
    id: "bare-metal",
    label: "Bare metal",
    defaultExpanded: false,
    options: [{ value: "maas", label: "MAAS" }],
  },
  sampleGroup,
  { value: "lxd", label: "LXD" },
  { value: "locked", label: "Locked host", disabled: true },
];

describe("isComboboxOptionGroup", () => {
  it("identifies option groups", () => {
    expect(isComboboxOptionGroup(sampleGroup)).toBe(true);
  });

  it("identifies standalone options", () => {
    expect(isComboboxOptionGroup({ value: "lxd", label: "LXD" })).toBe(false);
  });
});

describe("getComboboxGroupKey", () => {
  it("uses id when present", () => {
    expect(getComboboxGroupKey(sampleGroup)).toBe("cloud");
  });

  it("falls back to label when id is omitted", () => {
    expect(getComboboxGroupKey({ label: "Regions", options: [] })).toBe(
      "Regions",
    );
  });
});

describe("getComboboxOptionId", () => {
  it("keeps alphanumeric and hyphen values readable", () => {
    expect(getComboboxOptionId("list-1", "item-1")).toBe(
      "list-1-option-item-1",
    );
  });

  it("escapes spaces, underscores, and special characters without collisions", () => {
    const withSpace = getComboboxOptionId("list", "a b");
    const withHyphen = getComboboxOptionId("list", "a-b");
    const withUnderscore = getComboboxOptionId("list", "a_b");
    const withEncodedLike = getComboboxOptionId("list", "a_20_b");

    expect(withSpace).not.toMatch(/\s/);
    expect(
      new Set([withSpace, withHyphen, withUnderscore, withEncodedLike]).size,
    ).toBe(4);
  });
});

describe("matchComboboxOption", () => {
  it("matches all options when the query is blank", () => {
    expect(matchComboboxOption({ value: "a", label: "Alpha" }, "   ")).toBe(
      true,
    );
  });

  it("matches case-insensitively on the option label", () => {
    expect(
      matchComboboxOption({ value: "a", label: "Ubuntu LTS" }, "lts"),
    ).toBe(true);
    expect(
      matchComboboxOption({ value: "a", label: "Ubuntu LTS" }, "deb"),
    ).toBe(false);
  });
});

describe("filterComboboxItems", () => {
  it("returns all items when the query is blank", () => {
    expect(filterComboboxItems(mixedItems, "")).toEqual(mixedItems);
  });

  it("filters standalone options and drops empty groups", () => {
    const result = filterComboboxItems(mixedItems, "cloud");
    expect(result).toHaveLength(1);
    const first = result.at(0);
    expect(first && isComboboxOptionGroup(first)).toBe(true);
    if (first && isComboboxOptionGroup(first)) {
      expect(first.options.map((o) => o.value)).toEqual(["gcp"]);
    }
  });

  it("keeps matching standalone options alongside matching groups", () => {
    const result = filterComboboxItems(mixedItems, "l");
    expect(result.map((item) => item.label)).toEqual([
      "Cloud",
      "LXD",
      "Locked host",
    ]);
  });

  it("supports a custom predicate", () => {
    const result = filterComboboxItems(
      mixedItems,
      "aws",
      (option, q) => option.value === q,
    );
    expect(result).toHaveLength(1);
  });
});

describe("flattenComboboxOptions", () => {
  it("flattens all options in order", () => {
    expect(flattenComboboxOptions(mixedItems).map((o) => o.value)).toEqual([
      "maas",
      "aws",
      "gcp",
      "azure",
      "lxd",
      "locked",
    ]);
  });

  it("marks options inside a disabled group as disabled", () => {
    const disabledGroup: ComboboxOptionGroup = {
      label: "Disabled",
      disabled: true,
      options: [{ value: "x", label: "X" }],
    };
    const flat = flattenComboboxOptions([disabledGroup]);
    expect(flat.at(0)?.disabled).toBe(true);
  });
});

describe("collectNavigableOptions", () => {
  it("skips disabled options, disabled groups, and collapsed groups", () => {
    const expanded = createInitialExpandedGroups(mixedItems);
    const navigable = collectNavigableOptions(mixedItems, expanded);
    expect(navigable.map((o) => o.value)).toEqual(["aws", "gcp", "lxd"]);
  });

  it("includes options inside collapsed groups when forceExpandAll is true", () => {
    const expanded = createInitialExpandedGroups(mixedItems);
    const navigable = collectNavigableOptions(mixedItems, expanded, true);
    expect(navigable.map((o) => o.value)).toEqual([
      "maas",
      "aws",
      "gcp",
      "lxd",
    ]);
  });

  it("skips options inside disabled groups even when forceExpandAll is true", () => {
    const items: ComboboxItem[] = [
      {
        id: "off",
        label: "Off",
        disabled: true,
        options: [{ value: "x", label: "X" }],
      },
      { value: "y", label: "Y" },
    ];
    expect(
      collectNavigableOptions(items, new Set(["off"]), true).map(
        (o) => o.value,
      ),
    ).toEqual(["y"]);
  });
});

describe("getGroupSelectionState", () => {
  it("returns unchecked when no enabled option is selected", () => {
    expect(getGroupSelectionState(sampleGroup, new Set())).toEqual({
      state: "unchecked",
      selectedCount: 0,
      enabledCount: 2,
    });
  });

  it("returns indeterminate when some enabled options are selected", () => {
    expect(getGroupSelectionState(sampleGroup, new Set(["aws"]))).toEqual({
      state: "indeterminate",
      selectedCount: 1,
      enabledCount: 2,
    });
  });

  it("returns checked when all enabled options are selected", () => {
    expect(
      getGroupSelectionState(sampleGroup, new Set(["aws", "gcp"])),
    ).toEqual({
      state: "checked",
      selectedCount: 2,
      enabledCount: 2,
    });
  });

  it("handles groups where every option is disabled", () => {
    const allDisabled: ComboboxOptionGroup = {
      label: "All disabled",
      disabled: true,
      options: [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ],
    };
    expect(getGroupSelectionState(allDisabled, new Set()).state).toBe(
      "unchecked",
    );
    expect(getGroupSelectionState(allDisabled, new Set(["a"])).state).toBe(
      "indeterminate",
    );
    expect(getGroupSelectionState(allDisabled, new Set(["a", "b"])).state).toBe(
      "checked",
    );
  });
});

describe("toggleOptionSelection", () => {
  it("replaces selection in single mode", () => {
    expect(toggleOptionSelection(["a"], "b", false)).toEqual(["b"]);
  });

  it("adds and removes options in multiple mode", () => {
    expect(toggleOptionSelection(["a"], "b", true)).toEqual(["a", "b"]);
    expect(toggleOptionSelection(["a", "b"], "a", true)).toEqual(["b"]);
  });
});

describe("toggleGroupSelection", () => {
  it("selects all enabled options when unchecked or partial", () => {
    expect(toggleGroupSelection(["lxd"], sampleGroup)).toEqual([
      "lxd",
      "aws",
      "gcp",
    ]);
    expect(toggleGroupSelection(["aws"], sampleGroup)).toEqual(["aws", "gcp"]);
  });

  it("deselects all enabled options when all enabled options are selected", () => {
    expect(
      toggleGroupSelection(["lxd", "aws", "gcp", "azure"], sampleGroup),
    ).toEqual(["lxd", "azure"]);
  });

  it("leaves selection unchanged for disabled groups or groups with no enabled options", () => {
    expect(
      toggleGroupSelection(["lxd"], { ...sampleGroup, disabled: true }),
    ).toEqual(["lxd"]);
    expect(
      toggleGroupSelection(["lxd"], {
        label: "None",
        options: [{ value: "z", label: "Z", disabled: true }],
      }),
    ).toEqual(["lxd"]);
  });
});

describe("selectAllOptions", () => {
  it("selects every enabled option without duplicating existing values", () => {
    expect(selectAllOptions(["aws"], mixedItems)).toEqual([
      "aws",
      "maas",
      "gcp",
      "lxd",
    ]);
  });
});

describe("clearSelectableOptions", () => {
  it("clears enabled selections while keeping disabled pre-selected values", () => {
    expect(
      clearSelectableOptions(["aws", "azure", "lxd", "locked"], mixedItems),
    ).toEqual(["azure", "locked"]);
  });
});

describe("areValueSetsEqual", () => {
  it("compares sets regardless of order or duplicates", () => {
    expect(areValueSetsEqual(["a", "b"], ["b", "a"])).toBe(true);
    expect(areValueSetsEqual(["a", "a"], ["a"])).toBe(true);
    expect(areValueSetsEqual(["a"], ["a", "b"])).toBe(false);
    expect(areValueSetsEqual(["a", "c"], ["a", "b"])).toBe(false);
  });
});

describe("createInitialExpandedGroups", () => {
  it("expands groups by default unless defaultExpanded is false", () => {
    const expanded = createInitialExpandedGroups(mixedItems);
    expect(expanded.has("cloud")).toBe(true);
    expect(expanded.has("bare-metal")).toBe(false);
  });
});

import { render } from "@testing-library/react";
import type React from "react";
import { describe, it } from "vitest";
import expectNoAxeViolations from "../../../testing/expectNoAxeViolations.js";
import Component from "./ComboboxPopover.js";
import type { ComboboxItem } from "./types.js";

const flatItems: ComboboxItem[] = [
  { value: "a", label: "Alpha", count: 3 },
  { value: "b", label: "Beta", count: 12 },
  { value: "c", label: "Gamma", disabled: true, count: 5 },
];

const groupedItems: ComboboxItem[] = [
  {
    id: "g1",
    label: "Group 1",
    defaultExpanded: false,
    options: [{ value: "g1-a", label: "Item 1.1", count: 4 }],
  },
  {
    id: "g2",
    label: "Group 2",
    defaultExpanded: true,
    options: [
      { value: "g2-a", label: "Item 2.1", count: 20 },
      { value: "g2-b", label: "Item 2.2", count: 10 },
    ],
  },
  {
    id: "g3",
    label: "Non-selectable",
    selectable: false,
    options: [{ value: "g3-a", label: "Item 3.1" }],
  },
  { value: "standalone", label: "Standalone" },
];

const states: { name: string; element: React.ReactElement }[] = [
  {
    name: "a flat single-select popover",
    element: <Component items={flatItems} selectedValues={["a"]} />,
  },
  {
    name: "a flat multi-select popover with search and footer",
    element: (
      <Component
        items={flatItems}
        multiple
        showSearch
        showFooter
        selectedValues={["a"]}
        initialSelectedValues={[]}
        highlightedValue="b"
      />
    ),
  },
  {
    name: "a grouped multi-select popover with search, badges, and footer",
    element: (
      <Component
        items={groupedItems}
        multiple
        showSearch
        showGroupCounts
        showFooter
        selectedValues={["g2-a"]}
        initialSelectedValues={["g2-a"]}
      />
    ),
  },
  {
    name: "a disabled group popover",
    element: (
      <Component
        items={[
          {
            id: "disabled-g",
            label: "Locked",
            disabled: true,
            options: [{ value: "x", label: "Locked option", count: 2 }],
          },
        ]}
        multiple
        showGroupCounts
        selectedValues={["x"]}
      />
    ),
  },
  {
    name: "an empty state popover with search and footer",
    element: <Component items={[]} showSearch showFooter searchValue="zzz" />,
  },
];

describe("ComboboxPopover accessibility checks", () => {
  it.each(states)("has no axe violation as $name", async ({ element }) => {
    const { container } = render(element);
    await expectNoAxeViolations(container);
  });
});

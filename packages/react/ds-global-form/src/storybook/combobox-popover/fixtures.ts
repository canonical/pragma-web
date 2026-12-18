import type { ComboboxItem } from "../../lib/subcomponent/ComboboxPopover/types.js";

/** Flat list of 12 items used to demonstrate default rendering and 8-row overflow scrolling. */
export const longFlatItems: ComboboxItem[] = Array.from(
  { length: 12 },
  (_, index) => ({
    value: `item-${index + 1}`,
    label: `Item ${index + 1}`,
  }),
);

/** Short flat list with option counts for multi-select stories. */
export const flatItemsWithCounts: ComboboxItem[] = [
  { value: "item-1", label: "Item 1", count: 3 },
  { value: "item-2", label: "Item 2", count: 20 },
  { value: "item-3", label: "Item 3", count: 15 },
  { value: "item-4", label: "Item 4", count: 24 },
];

/** Mixed list of collapsible category groups and standalone options with counts. */
export const categorizedItems: ComboboxItem[] = [
  {
    id: "group-1",
    label: "Group 1",
    defaultExpanded: false,
    options: [
      { value: "item-1-1", label: "Item 1.1", count: 12 },
      { value: "item-1-2", label: "Item 1.2", count: 8 },
    ],
  },
  {
    id: "group-2",
    label: "Group 2",
    defaultExpanded: true,
    options: [
      { value: "item-2-1", label: "Item 2.1", count: 20 },
      { value: "item-2-2", label: "Item 2.2", count: 10 },
      { value: "item-2-3", label: "Item 2.3", count: 24 },
    ],
  },
  {
    id: "group-3",
    label: "Group 3",
    defaultExpanded: false,
    options: [
      { value: "item-3-a", label: "Item 3.A", count: 4 },
      { value: "item-3-b", label: "Item 3.B", count: 9 },
    ],
  },
  { value: "item-3-1", label: "Item 3.1" },
  { value: "item-3-2", label: "Item 3.2" },
];

/** Category groups whose headers expand and collapse without a group checkbox. */
export const nonSelectableGroupItems: ComboboxItem[] = [
  {
    id: "regions-eu",
    label: "Europe",
    selectable: false,
    options: [
      { value: "eu-west-1", label: "Ireland", count: 14 },
      { value: "eu-central-1", label: "Frankfurt", count: 19 },
    ],
  },
  {
    id: "regions-us",
    label: "North America",
    selectable: false,
    options: [
      { value: "us-east-1", label: "Virginia", count: 31 },
      { value: "us-west-2", label: "Oregon", count: 11 },
    ],
  },
];

/** Disabled category group and disabled options in both checked and unchecked states. */
export const disabledItems: ComboboxItem[] = [
  {
    id: "disabled-group",
    label: "Group 2",
    disabled: true,
    defaultExpanded: true,
    options: [
      { value: "d-2-1", label: "Item 2.1", count: 20 },
      { value: "d-2-2", label: "Item 2.2", count: 10 },
      { value: "d-2-3", label: "Item 2.3", count: 24 },
    ],
  },
  { value: "d-standalone", label: "Disabled option", disabled: true, count: 5 },
  { value: "enabled-option", label: "Enabled option", count: 14 },
];

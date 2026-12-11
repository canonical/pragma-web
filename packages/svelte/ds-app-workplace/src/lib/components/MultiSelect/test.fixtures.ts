import type { MultiSelectProps } from "./types.js";

export const props = {
  label: "Discipline",
  allLabel: "All",
  searchLabel: "Search disciplines",
  clearLabel: "Clear selection",
  selectionClearedLabel: "Selection cleared.",
  keyboardInstructions:
    "Use Up and Down to move between options and Space to select or deselect.",
  noMatchesLabel: "No matching disciplines",
  selectedCountLabel: (count) => `${count} selected`,
  resultCountLabel: (count) => (count === 1 ? "1 result" : `${count} results`),
  options: [
    { value: "design", label: "Design" },
    { value: "engineering", label: "Engineering" },
    { value: "product", label: "Product" },
  ],
  selected: [],
  onchange: () => {},
} satisfies MultiSelectProps;

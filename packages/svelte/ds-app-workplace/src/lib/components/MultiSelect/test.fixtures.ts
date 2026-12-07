import type { MultiSelectProps } from "./types.js";

export const props = {
  label: "Discipline",
  allLabel: "All",
  searchLabel: "Search disciplines",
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

import type { MultiSelectProps } from "./types.js";

export const props = {
  label: "Discipline",
  options: [
    { value: "design", label: "Design" },
    { value: "engineering", label: "Engineering" },
    { value: "product", label: "Product" },
  ],
  selected: [],
  onchange: () => {},
} satisfies MultiSelectProps;

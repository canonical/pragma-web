import type { TimelineFilterOption, TimelineItem } from "../types.js";

/**
 * Build the unique filter options for a list of items, in first-seen order.
 * Each option takes its label from the first item that carries its value,
 * and falls back to the value itself.
 */
export default function buildFilterOptions(
  items: readonly TimelineItem[],
  getValue: (item: TimelineItem) => string | undefined,
  getLabel: (item: TimelineItem) => string | undefined,
): TimelineFilterOption[] {
  const labels = new Map<string, string>();
  for (const item of items) {
    const value = getValue(item);
    if (value === undefined || labels.has(value)) {
      continue;
    }
    labels.set(value, getLabel(item) ?? value);
  }
  return [...labels.entries()].map(([value, label]) => ({ value, label }));
}

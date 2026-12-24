import type { TemplateResult } from "lit";
import renderFilterOptions from "../../lib/elements/DataViewsQueryBar/common/renderFilterOptions.js";
import type { BlockContext } from "../blocks/index.js";
import { STATUSES } from "./constants.js";

/**
 * One status at a time, after "All", as a radio group behaves. Story-only.
 *
 * @param context - The story's host, which keeps the status chosen.
 * @param initial - The status that applies as the story starts, or none.
 * @returns The words.
 */
export default function renderStatusWords(
  { scripted, state, set }: BlockContext,
  initial: string | null = null,
): TemplateResult {
  const status = "status" in state ? state.status : initial;
  return renderFilterOptions({
    id: "status",
    label: "Status",
    scripted,
    options: [
      {
        value: "",
        label: "All",
        current: status === null,
        onSelect: () => set({ status: null }),
      },
      ...STATUSES.map(({ value, count }) => ({
        value,
        label: value,
        count,
        current: status === value,
        onSelect: () => set({ status: value }),
      })),
    ],
  });
}

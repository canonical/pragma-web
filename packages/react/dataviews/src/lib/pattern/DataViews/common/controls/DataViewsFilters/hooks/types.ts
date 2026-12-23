/** Hook domain types for Filters: every hook's props and result. */
import type { Filters, FiltersState } from "@canonical/dataviews-core/bindings";
import type { RefCallback, RefObject } from "react";
import type { ContextOptions } from "../../../../types.js";
import type { DataViewsFiltersProps } from "../types.js";

/** What `useFilters` takes: the form, the root, and the fields that always show. */
export type UseFiltersProps = readonly [
  formRef: RefObject<HTMLFormElement | null>,
  root: ContextOptions,
  options: Pick<DataViewsFiltersProps, "primary">,
];

/** What `useFilters` returns. */
export type UseFiltersResult = {
  /** The machine, whose commands the controls run. */
  readonly filters: Filters;
  readonly state: FiltersState;
  /** The ref of "More filters", which may have opened before scripts ran. */
  readonly moreRef: RefObject<HTMLDetailsElement | null>;
  /** The ref of its summary, whose activation opens and closes it. */
  readonly summaryRef: RefCallback<HTMLElement>;
};

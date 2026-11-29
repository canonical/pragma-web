import type { QueryState, SortTerm } from "@canonical/dataviews-core";
import { useDataViewsValue } from "../../../hooks/index.js";
import { areSortListsEqual } from "../../../utils/index.js";
import type { UseAppliedSortProps, UseAppliedSortResult } from "./types.js";

/** Read the applied sort terms of a query state: one selector for every reader. */
const selectSort = (query: QueryState): readonly SortTerm[] => query.slice.sort;

/**
 * The applied sort terms, and nothing else of the query state: held at one
 * identity while they read the same, so a page turning or a filter moving
 * re-renders nothing that lists the terms.
 *
 * @note Impure: subscribes to the provider's query state while mounted.
 */
export default function useAppliedSort(
  ...[provider]: UseAppliedSortProps
): UseAppliedSortResult {
  return useDataViewsValue(provider.store.query.state, {
    select: selectSort,
    isEqual: areSortListsEqual,
  });
}

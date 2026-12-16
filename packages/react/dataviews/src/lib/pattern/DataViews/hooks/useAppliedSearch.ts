import type { QueryState } from "@canonical/dataviews-core";
import { useDataViewsValue } from "../../../hooks/index.js";
import type { UseAppliedSearchProps, UseAppliedSearchResult } from "./types.js";

/** Read the applied search of a query state, empty for none. */
const selectSearch = (query: QueryState): string => query.slice.search ?? "";

/**
 * The applied search text, and nothing else of the query state: a page
 * turning or a filter moving re-renders no search box.
 *
 * @note Impure: subscribes to the provider's query state while mounted.
 */
export default function useAppliedSearch(
  ...[provider]: UseAppliedSearchProps
): UseAppliedSearchResult {
  return useDataViewsValue(provider.store.query.state, {
    select: selectSearch,
  });
}

import type { DataViewsProvider } from "@canonical/dataviews-core";

/** Where the query leads without its search: a search form's hidden fields. */
export default function spellWithoutSearch(
  query: DataViewsProvider["store"]["query"],
): string | null {
  const { slice, window } = query.state.get();
  return query.spellHref({
    slice: { ...slice, search: null },
    window: { ...window, page: 1, cursor: null },
  });
}

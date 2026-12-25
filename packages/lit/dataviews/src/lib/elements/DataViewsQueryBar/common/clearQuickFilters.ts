import type { QueryGroup } from "@canonical/dataviews-core";
import type {
  KeyPress,
  QuickFilter,
  QuickFilters,
} from "@canonical/dataviews-core/bindings";

/** The key that drops what is typed in an input and does not apply. */
const ESCAPE: KeyPress = {
  key: "Escape",
  shift: false,
  modified: false,
  composing: false,
  caret: null,
};

/**
 * Clear quick filters as the reset of a form empties them: every conjunct on
 * their fields in one step of history, what is typed and does not apply, and
 * the search over their options.
 *
 * @param query - The query they edit.
 * @param quick - The machine that holds what is typed in them.
 * @param filters - Those to clear.
 * @note Impure: edits the query and the machine; it moves no focus.
 */
export default function clearQuickFilters(
  query: QueryGroup,
  quick: Pick<QuickFilters, "press" | "type">,
  filters: readonly QuickFilter[],
): void {
  const fields = new Set(filters.map(({ field }) => field));
  const placed = new Map<string, number>();
  query.editPredicates({
    remove: query.state
      .get()
      .slice.filter.filter(({ field }) => fields.has(field))
      .map(({ field, operator }) => {
        const address = JSON.stringify([field, operator]);
        const nth = placed.get(address) ?? 0;
        placed.set(address, nth + 1);
        return { field, operator, nth };
      }),
    add: [],
  });
  for (const filter of filters) {
    if ("inputs" in filter) {
      for (const { id } of filter.inputs) {
        quick.press(id, ESCAPE);
      }
    }
    if ("search" in filter && filter.search !== null) {
      quick.type(filter.search.id, "");
    }
  }
}

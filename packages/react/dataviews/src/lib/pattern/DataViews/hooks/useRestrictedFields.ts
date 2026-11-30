import type { QueryState } from "@canonical/dataviews-core";
import { useDataViewsValue } from "../../../hooks/index.js";
import type {
  UseRestrictedFieldsProps,
  UseRestrictedFieldsResult,
} from "./types.js";

/** Whether two tallies hold the same fields with the same counts. */
const areTalliesEqual = (
  a: UseRestrictedFieldsResult,
  b: UseRestrictedFieldsResult,
): boolean =>
  a.size === b.size && [...a].every(([field, count]) => b.get(field) === count);

/** Count how many predicates the applied query holds on each field it restricts. */
const countRestrictedFields = (
  query: QueryState,
): UseRestrictedFieldsResult => {
  const counted = new Map<string, number>();
  for (const { field } of query.slice.filter) {
    counted.set(field, (counted.get(field) ?? 0) + 1);
  }
  return counted;
};

/**
 * The fields the applied query restricts, each with how many predicates it
 * holds, and nothing else of the query state: held at one identity while it
 * reads the same, so a page turning or an edit to a bound that
 * stands re-renders nothing that places controls by it.
 *
 * @note Impure: subscribes to the provider's query state while mounted.
 */
export default function useRestrictedFields(
  ...[provider]: UseRestrictedFieldsProps
): UseRestrictedFieldsResult {
  return useDataViewsValue(provider.store.query.state, {
    select: countRestrictedFields,
    isEqual: areTalliesEqual,
  });
}

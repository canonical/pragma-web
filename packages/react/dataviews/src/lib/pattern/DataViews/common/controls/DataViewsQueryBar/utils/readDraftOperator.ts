import type { PredicateOperator } from "@canonical/dataviews-core";
import type { QueryBarDraft } from "../types.js";

/**
 * The operator a draft's clause holds: a field's, null until chosen, and
 * null for the search's. Pure.
 *
 * @param draft - The draft.
 * @returns Its operator, or null.
 */
export default function readDraftOperator(
  draft: QueryBarDraft,
): PredicateOperator | null {
  return draft.kind === "predicate" ? draft.operator : null;
}

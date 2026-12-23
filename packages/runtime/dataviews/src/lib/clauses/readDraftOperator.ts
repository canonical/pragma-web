import type { PredicateOperator } from "../query/index.js";
import type { QueryBarDraft } from "./types.js";

/**
 * The operator a draft's clause holds: a field's, null until chosen, and
 * null for the search's. Pure.
 *
 * @param draft - The draft.
 * @returns Its operator, or null.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readDraftOperator(
  draft: QueryBarDraft,
): PredicateOperator | null {
  return draft.kind === "predicate" ? draft.operator : null;
}

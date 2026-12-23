import type { QueryState } from "../store/index.js";
import { isNarrowingIssue } from "../wire/index.js";
import readClauses from "./readClauses.js";
import type { QueryClause } from "./types.js";

/**
 * The clauses the bar shows as chips, in order: one per conjunct, a
 * field's two bounds as one range, the search, then each refused filter
 * or search a link carried. A refused parameter that narrows nothing,
 * such as a sort, has no chip here. Pure.
 *
 * @param state - The query state.
 * @returns The chips' clauses.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function listChipClauses(
  state: QueryState,
): readonly QueryClause[] {
  return readClauses(state).filter(
    (clause) => clause.kind !== "refused" || isNarrowingIssue(clause.issue),
  );
}

import { type QueryBarDraft, readDraftId } from "../clauses/index.js";

/**
 * Whether two drafts stand for one clause: one chip and, in a range's chip,
 * one bound. Pure.
 *
 * @param a - One draft.
 * @param b - The other.
 * @returns True when they stand for one clause.
 */
export default function isSameClause(
  a: QueryBarDraft,
  b: QueryBarDraft,
): boolean {
  return (
    readDraftId(a) === readDraftId(b) &&
    a.origin?.ref?.operator === b.origin?.ref?.operator
  );
}

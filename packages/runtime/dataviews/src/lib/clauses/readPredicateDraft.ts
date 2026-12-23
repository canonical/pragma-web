import type { QueryBarDraft } from "./types.js";

/**
 * A draft on a field's clause, or null for the search's draft and for none.
 * Pure.
 *
 * @param draft - The draft, if any.
 * @returns The draft when it edits a field's clause, otherwise null.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readPredicateDraft(
  draft: QueryBarDraft | null | undefined,
): Extract<QueryBarDraft, { readonly kind: "predicate" }> | null {
  return draft?.kind === "predicate" ? draft : null;
}

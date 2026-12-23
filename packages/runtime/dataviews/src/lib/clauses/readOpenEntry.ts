import { assertInvariant } from "../assertion/index.js";
import readPredicateDraft from "./readPredicateDraft.js";
import type { QueryBarDraft, QueryBarPart, QueryBarSession } from "./types.js";

/**
 * The session while a chip's Entry is open on a field's clause, narrowed to
 * it: only such an Entry hears its keys, so any other session is a broken
 * invariant and throws. Pure.
 *
 * @param session - The bar's edit session.
 * @returns The session, its draft a field's clause and its part set.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readOpenEntry(
  session: QueryBarSession,
): QueryBarSession & {
  readonly draft: Extract<QueryBarDraft, { readonly kind: "predicate" }>;
  readonly part: QueryBarPart;
} {
  return {
    ...session,
    draft: assertInvariant(
      readPredicateDraft(session.draft),
      "only an Entry on a field's clause hears its keys",
    ),
    part: assertInvariant(session.part, "only an open Entry hears its keys"),
  };
}

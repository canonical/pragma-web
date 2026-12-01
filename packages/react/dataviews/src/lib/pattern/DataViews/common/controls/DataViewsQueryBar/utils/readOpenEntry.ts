import { assertInvariant } from "@canonical/dataviews-core/bindings";
import type { QueryBarDraft, QueryBarPart, QueryBarSession } from "../types.js";
import readPredicateDraft from "./readPredicateDraft.js";

/**
 * The session while a chip's Entry is open on a field's clause, narrowed to
 * it: only such an Entry hears its keys, so any other session is a broken
 * invariant and throws. Pure.
 *
 * @param session - The bar's edit session.
 * @returns The session, its draft a field's clause and its part set.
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

import type {
  QueryBarDraft,
  QueryPredicateClause,
  QuerySearchClause,
} from "../clauses/index.js";

/**
 * A chip's clause as it applies, as the draft an edit starts from. Pure.
 *
 * @param clause - The clause.
 * @returns The draft.
 */
export default function readAppliedDraft(
  clause: QueryPredicateClause | QuerySearchClause,
): QueryBarDraft {
  if (clause.kind === "search") {
    return {
      kind: "search",
      origin: { id: clause.id, ref: null },
      text: clause.search,
    };
  }
  const { id, refs, predicate } = clause;
  return {
    kind: "predicate",
    origin: { id, ref: refs[0], held: predicate },
    field: predicate.field,
    operator: predicate.operator,
    operands: predicate.operands,
  };
}

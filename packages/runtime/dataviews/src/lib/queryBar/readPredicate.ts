import { assertInvariant } from "../assertion/index.js";
import type { Predicate } from "../query/index.js";
import type { PredicateDraft } from "./types.js";

/**
 * What a complete clause asks of the query. Throws while its operator is not
 * chosen. Pure.
 *
 * @param draft - The clause.
 * @returns The predicate.
 */
export default function readPredicate({
  field,
  operator,
  operands,
}: PredicateDraft): Predicate {
  return {
    field,
    operator: assertInvariant(operator, "a complete clause has an operator"),
    operands,
  };
}

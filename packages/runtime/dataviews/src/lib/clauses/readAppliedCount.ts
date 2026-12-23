import { readCondition } from "../query/index.js";
import type { PlacedConjunct, QuickFilterApplied } from "./types.js";

/**
 * A quick filter's applied values: every operand its field's conjuncts
 * hold, a presence or a bound counting one, and the condition they all
 * assert, where they assert one. Pure.
 *
 * @param conjuncts - The field's conjuncts.
 * @returns The count, and the shared condition.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readAppliedCount(
  conjuncts: readonly PlacedConjunct[],
): QuickFilterApplied {
  const count = conjuncts.reduce(
    (sum, { predicate }) => sum + Math.max(predicate.operands.length, 1),
    0,
  );
  const conditions = new Set(
    conjuncts.map(({ predicate }) => readCondition(predicate)),
  );
  const [condition] = conditions;
  return conditions.size === 1 ? { count, condition } : { count };
}

import type { PredicateOperator } from "./types.js";
/**
 * Why a count of operands is not one the operator carries, or null when it
 * is: `isAny` and `isNone` need at least one, every other operator exactly
 * one.
 */
export default function rejectOperandArity(operator: PredicateOperator, count: number): string | null;

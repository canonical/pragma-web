import type { Predicate } from "./types.js";
/**
 * Semantic predicate equality: the same address, and the same operands —
 * as a set for `isAny` and `isNone`, whose operand order never matters, and
 * in order for every other operator. Pure.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function arePredicatesEqual(a: Predicate, b: Predicate): boolean;

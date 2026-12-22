import type { Predicate, PredicateCondition } from "./types.js";
/**
 * The condition a predicate asserts about a record, read from its operator:
 * `isAny` and `is` include; `isNone`, `isNot` and `notContains` exclude;
 * `contains`, `startsWith` and `endsWith` match; `gte` and `lte` bound a
 * range. `isSet` reads its operand: `false` excludes, and `true`, or no
 * operand at all, asserts presence. An operator outside the grammar
 * throws. Pure.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readCondition(predicate: Predicate): PredicateCondition;

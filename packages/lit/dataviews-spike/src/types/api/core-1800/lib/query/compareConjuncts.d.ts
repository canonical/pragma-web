import type { Predicate } from "./types.js";
/**
 * The total order of conjuncts in a canonical slice: by address — the
 * field, then the operator — and then by operands, compared from the left,
 * a shorter list first where one is the start of the other. Zero only for
 * conjuncts the query cannot tell apart once their operands are
 * canonical, which is how a canonical slice collapses `A AND A` to `A`.
 * Pure.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function compareConjuncts(a: Predicate, b: Predicate): number;

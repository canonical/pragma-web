import type { Slice } from "./types.js";
/**
 * Normalize a slice to its canonical form: set operands are sets, every
 * conjunct is kept — two on one address both restrict — ordered by
 * address and then by operands, and only identical conjuncts collapse,
 * since `A AND A` is `A`; sort and group terms keep their order
 * with a repeated sort field collapsed to its first occurrence, and an empty
 * search is no search. Idempotent:
 * `canonicalizeSlice(canonicalizeSlice(x))` equals `canonicalizeSlice(x)`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function canonicalizeSlice(slice: Slice): Slice;

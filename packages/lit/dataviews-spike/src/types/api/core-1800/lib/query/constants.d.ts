/**
 * What the query grammar fixes: the operands each operator carries, and
 * the default window and empty slice every collection starts from.
 */
import type { PredicateOperator, ResultWindow, Slice } from "./types.js";
/**
 * How many operands each operator carries: `isAny` and `isNone` a non-empty
 * set, every other operator exactly one.
 * An operator carrying `many` is a set operator: its operands are compared,
 * canonicalized and spelled as a set.
 */
export declare const OPERATOR_ARITY: Readonly<Record<PredicateOperator, "one" | "many">>;
/**
 * The window a collection starts on when nothing else says otherwise: the first
 * page of fifty, from the start of the result, with nothing collapsed. One
 * owner, so the window the coordinator starts on and a parameter set carrying
 * no window cannot drift apart.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export declare const DEFAULT_WINDOW: ResultWindow;
/**
 * The query that restricts nothing: no filter, no search, no ordering of
 * its own and no grouping. One owner, so the query the coordinator starts on, a
 * parameter set carrying no query and a caller building one cannot drift
 * apart, and the twin of `DEFAULT_WINDOW` that completes a `Query`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export declare const EMPTY_SLICE: Slice;

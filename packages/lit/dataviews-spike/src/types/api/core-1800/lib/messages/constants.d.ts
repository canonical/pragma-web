/**
 * The messages domain's constants: the English record DataViews ships with,
 * and the words its messages are built from — each direction, each
 * operator as a chip shows and speaks it, what a
 * saved-view command not done or in flight says, and the note an edit that
 * cannot apply ends with.
 */
import type { PredicateOperand, PredicateOperator, SortDirection } from "../query/index.js";
import type { ViewCommand } from "../views/index.js";
import type { DataViewsMessages } from "./types.js";
/** The word each direction reads as in English. */
export declare const DIRECTIONS: Readonly<Record<SortDirection, string>>;
/** How an English message starts when a saved-view command did not happen. */
export declare const NOT_DONE: Readonly<Record<ViewCommand, string>>;
/** What an English message says of a saved-view command in flight. */
export declare const PENDING: Readonly<Record<ViewCommand, string>>;
/** What the earlier restriction does while an edit cannot apply. */
export declare const STILL_APPLIES = "The previous restriction still applies.";
/** Each operator's words, as they read from its operands. */
type OperatorWords = Readonly<Record<PredicateOperator, (operands: readonly PredicateOperand[]) => string>>;
/**
 * How each operator is worded, from its operands: the one table of
 * English operator words. Keyed by operator, so an operator the grammar
 * gains fails to compile until it is worded.
 */
export declare const OPERATORS_SPOKEN: OperatorWords;
/**
 * What a chip shows for each operator: its symbol, or, where it has none,
 * the words it is spoken by, so a control's name holds what it shows.
 */
export declare const OPERATORS_SHOWN: OperatorWords;
/**
 * The words DataViews ships with: English, a `MessageRecord`.
 */
export declare const DEFAULT_MESSAGES: DataViewsMessages;
export {};

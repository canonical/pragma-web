import type { PredicateOperator } from "../query/index.js";
import type { TypedSymbol } from "./types.js";

/** Make a symbol read exactly as it says. */
const createExactSymbol = (symbol: string): TypedSymbol => ({
  symbol,
  widened: false,
});

/** Make a symbol read as the bound it stops short of: `>` as at least. */
const createWidenedSymbol = (symbol: string): TypedSymbol => ({
  symbol,
  widened: true,
});

/**
 * The symbols a reader may type for each operator: the one table typed
 * symbols resolve through. What a chip shows comes from the messages
 * record. Keyed by operator, so an operator added to the grammar fails to
 * compile until it is given its symbols. Operators spelled only in words
 * have none.
 */
export const OPERATOR_SYMBOLS: Readonly<
  Record<PredicateOperator, readonly TypedSymbol[]>
> = Object.freeze({
  isAny: [createExactSymbol(":")],
  is: [createExactSymbol(":")],
  isNone: [createExactSymbol("!="), createExactSymbol("≠")],
  isNot: [createExactSymbol("!="), createExactSymbol("≠")],
  gte: [
    createExactSymbol(">="),
    createExactSymbol("≥"),
    createWidenedSymbol(">"),
  ],
  lte: [
    createExactSymbol("<="),
    createExactSymbol("≤"),
    createWidenedSymbol("<"),
  ],
  isSet: [],
  contains: [],
  notContains: [],
  startsWith: [],
  endsWith: [],
});

/**
 * The roving id of the chip a clause is built in, before it applies.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const DRAFT_ID = "draft";

import type { QueryCommand, QueryCommandResult, ResultWindow, Slice } from "./types.js";
/**
 * Apply one addressed query command as a coherent transition: a changed
 * query resets the window to its first page, window-only commands leave the
 * query untouched, and a semantically unchanged edit changes nothing: a
 * conjunct added where the slice already holds it among them.
 * Commands that violate the bounded grammar (empty fields, wrong arities,
 * non-finite numbers, non-positive or fractional window values, an empty
 * cursor token) are rejected with the input state unchanged, and so is one
 * naming a conjunct the slice does not hold: a place that is no whole
 * number, one past the conjuncts at its address, or a conjunct an edit
 * names twice. A clear naming no part of the query, or one it has not, is
 * rejected too.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function applyQueryCommand(slice: Slice, window: ResultWindow, command: QueryCommand): QueryCommandResult;

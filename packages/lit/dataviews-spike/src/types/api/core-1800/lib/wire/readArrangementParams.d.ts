import type { ArrangementParams } from "./types.js";
/**
 * The column arrangement a set of parameters carries for each table, by
 * its id; an order with no hidden parameter hides none, and a blank value
 * names no column.
 */
export default function readArrangementParams(params: URLSearchParams): ReadonlyMap<string, ArrangementParams>;

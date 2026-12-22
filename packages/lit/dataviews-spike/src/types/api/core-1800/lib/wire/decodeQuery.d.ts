import type { DecodedQuery, DecodeQueryConfig } from "./types.js";
/**
 * Read one parameter set as a query and its window.
 *
 * The schema enforces every owned clause: values are parsed to their field's
 * type, operators are checked against the field's kind, and a clause that
 * fails is left out and reported. A third segment is the conjunct's
 * ordinal, `tags__isAny__1`. With the source's capabilities, a clause it
 * cannot execute is refused the same way. A key spelled `name__operator`
 * with one of the grammar's operators is a filter even when the collection
 * declares no such field, and is refused as `undeclared-field`; any other
 * parameter naming no field of this collection belongs to the host and is
 * left alone: unknown, not invalid. A blank value is a form control left empty
 * and reads as no clause, so a GET form submits cleanly.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function decodeQuery(config: DecodeQueryConfig): DecodedQuery;

import type { NumberReading, NumberUnits } from "./types.js";
/**
 * Read typed text as a number in base units: a plain decimal, optionally
 * followed by one of the units' display symbols, matched case-insensitively
 * and multiplied by its factor, scaled from the digits typed and the
 * factor's, so `4.03 kB` at a factor of 1000 is exactly 4030. Where the
 * field has units, spaces around the text are not part of it, and text on
 * its way to a value — `16 `, `16 G`, `-`, `1.` — is incomplete rather than
 * wrong; a whole symbol the field does not have is its own reading. The
 * decimal point is `.` or the reader's own decimal separator, which the
 * caller passes in, so `16,5 GiB` reads where the separator is `,`; a
 * grouping separator is never read.
 */
export default function parseNumberWithUnit(input: string, units: NumberUnits | undefined, decimalSeparator?: string): NumberReading;

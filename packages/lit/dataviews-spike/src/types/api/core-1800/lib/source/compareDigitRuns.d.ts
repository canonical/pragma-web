/**
 * Order two strings as numeric collation does for their digits, without
 * locale data: each string is read as runs of digits and runs of other
 * characters, a digit run compares by the number it spells and any other run
 * by code point, so `item2` orders before `item10`.
 *
 * It keeps numeric order and nothing else a locale would: case and accents
 * order by code point. A digit run compares at any length — leading zeros
 * dropped, a longer run the larger number — and is never read as a
 * floating-point number, so no precision is lost. A string with fewer runs
 * orders first where the runs it has tie, and strings the runs leave equal —
 * `a02` and `a2` — compare as whole strings, differing only in zeros, so the order stays
 * total and one list sorts one way whatever order it arrives in.
 *
 * It reads both strings in place, allocating nothing, and reads a run of
 * other text only to its first difference, because a sort calls it for
 * every comparison.
 */
export default function compareDigitRuns(a: string, b: string): number;

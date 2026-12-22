/**
 * Whether a string is a real ISO-8601 calendar date, `YYYY-MM-DD`.
 *
 * A real calendar check: `Date.parse` is not portable here — JavaScriptCore
 * accepts out-of-range dates such as 2026-02-30 by rolling them over.
 *
 * One check for a filter bound and for a date field's row value, so
 * ordering reads a calendar date the way the schema validates one.
 */
export default function isCalendarDate(value: string): boolean;

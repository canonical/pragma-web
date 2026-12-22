/**
 * The instant a date field's row value stands at, or null when it stands at
 * none. A date field filters over calendar dates, while a row may carry the
 * same day several ways, so ordering reads each as one number: a `Date`,
 * epoch milliseconds, a calendar-date string read as UTC midnight, or an
 * ISO-8601 string carrying `Z` or an offset. Everything else — an
 * unparseable string, a local-time string, an invalid `Date`, a non-finite
 * number — has no instant, and orders as empty.
 */
export default function readInstant(value: unknown): number | null;

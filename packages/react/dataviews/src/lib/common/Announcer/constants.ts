/**
 * How long the announcer waits after the first of several messages before it
 * speaks them together, in milliseconds: what one interaction says in the
 * same moment reads as one announcement.
 */
export const COALESCE_DELAY_MS = 100;

/**
 * How long an announcement stays in the region once spoken, in milliseconds:
 * long enough for a screen reader to read it from the page, then gone, so the
 * region never accumulates what nobody will read again.
 */
export const CLEAR_DELAY_MS = 7000;

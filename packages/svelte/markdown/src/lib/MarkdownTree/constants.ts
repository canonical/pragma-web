/**
 * Elements whose whitespace-only text children are not drawn: HTML moves
 * text out of a table, so the browser's DOM would not match the server's
 * markup, and the React drawer leaves them out too.
 */
export const TABLE_SECTIONS: ReadonlySet<string> = new Set([
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
]);

/** Matches text that is only whitespace. */
export const WHITESPACE = /^[ \t\n\f\r]*$/;

/** Matches the name of a tag: a name that starts with a capital letter. */
export const TAG_NAME = /^[A-Z]/;

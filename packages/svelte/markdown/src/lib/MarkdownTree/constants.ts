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

/** Property names a tree uses that HTML spells differently. */
export const HTML_ATTRIBUTE_NAMES: Readonly<Record<string, string>> = {
  className: "class",
  htmlFor: "for",
};

/** Matches a `data…` or `aria…` property name, as hast spells it. */
export const DASHED_PROPERTY = /^(data|aria)[A-Z]/;

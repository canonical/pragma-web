/**
 * Elements whose whitespace-only text children a drawer leaves out: a
 * browser moves text out of a table, and React and Svelte refuse it there.
 */
export const TABLE_SECTIONS: ReadonlySet<string> = new Set([
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
]);

/** The hast property names whose HTML attribute is spelled otherwise. */
export const ATTRIBUTE_NAMES: Readonly<Record<string, string>> = {
  className: "class",
  htmlFor: "for",
};

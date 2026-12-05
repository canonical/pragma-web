/**
 * Elements whose whitespace-only text children are not drawn: React refuses
 * text directly inside them, as HTML moves it out of a table.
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

/** Table cells, whose `align` is drawn as a `text-align` style. */
export const TABLE_CELLS: ReadonlySet<string> = new Set(["td", "th"]);

/** Property names a tree may use that React spells differently. */
export const REACT_PROPERTY_NAMES: Readonly<Record<string, string>> = {
  class: "className",
  for: "htmlFor",
};

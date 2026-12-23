import readPlainText from "./readPlainText.js";
import type { ListedControl } from "./types.js";

/** A state in one spelling: one that is left out is null, and only that. */
const spellState = (state: unknown): string =>
  JSON.stringify(state ?? null, (_, value) =>
    typeof value === "string" ? readPlainText(value) : value,
  );

/** The query an address carries, whatever path it is on. */
const readQuery = (href: unknown): string =>
  String(href ?? "").replace(/^[^?]*/, "");

/**
 * Whether a listed control is in one state a case names. Five are read
 * rather than compared: `in` names one of the groups around it,
 * `descriptionIncludes` a part of its description, `textIncludes` a part of
 * its text, `href` is the query of
 * its address, and `hrefHas` some of that query's parameters.
 */
export default function isInState(
  control: ListedControl,
  state: string,
  wanted: unknown,
): boolean {
  switch (state) {
    case "in":
      return (
        Array.isArray(control["in"]) &&
        control["in"].some((place) => spellState(place) === spellState(wanted))
      );
    case "descriptionIncludes":
      return readPlainText(String(control["description"] ?? "")).includes(
        String(wanted),
      );
    case "textIncludes":
      return readPlainText(String(control["text"] ?? "")).includes(
        String(wanted),
      );
    case "href":
      return readQuery(control["href"]) === wanted;
    case "hrefHas": {
      const params = new URLSearchParams(readQuery(control["href"]));
      return Object.entries(Object(wanted)).every(
        ([name, values]) =>
          spellState(params.getAll(name)) === spellState(values),
      );
    }
    default:
      return spellState(control[state]) === spellState(wanted);
  }
}

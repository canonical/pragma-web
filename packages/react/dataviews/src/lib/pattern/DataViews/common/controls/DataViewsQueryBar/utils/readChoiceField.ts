import type { QueryBarChoice } from "../types.js";

/**
 * The field a choice names, or null for a choice of anything else. Pure.
 *
 * @param choice - The chosen suggestion.
 * @returns The field of a field choice, otherwise null.
 */
export default function readChoiceField(choice: QueryBarChoice): string | null {
  return choice.kind === "field" ? choice.field : null;
}

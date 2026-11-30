import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import spellPrimitiveValue from "./spellPrimitiveValue.js";

/**
 * A field's value as text: an option by its label, any other primitive as
 * itself, and nothing for a value text cannot show.
 *
 * @param field - The field the value is of.
 * @param value - The value, as the record holds it.
 * @param names - The names the renderer gives the data.
 * @returns The text, or null.
 */
export default function spellFieldValue(
  field: string,
  value: unknown,
  names: Pick<ResolvedLabels, "readOptionLabel">,
): string | null {
  return typeof value === "string" || typeof value === "number"
    ? names.readOptionLabel(field, value)
    : spellPrimitiveValue(value);
}

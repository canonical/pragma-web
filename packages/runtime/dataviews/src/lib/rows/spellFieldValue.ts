import type { ResolvedLabels } from "../labels/index.js";

/**
 * A field's value as text: an option by its label, any other primitive as
 * itself, and null for a value text cannot show, such as an object, which
 * needs a cell of its own. Pure.
 *
 * @param field - The field the value is of.
 * @param value - The value, as the record holds it.
 * @param names - The names of the data.
 * @returns The text, or null.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function spellFieldValue(
  field: string,
  value: unknown,
  names: Pick<ResolvedLabels, "readOptionLabel">,
): string | null {
  switch (typeof value) {
    case "string":
    case "number":
      return names.readOptionLabel(field, value);
    case "bigint":
    case "boolean":
      return String(value);
    default:
      return null;
  }
}

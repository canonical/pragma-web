import type { ColumnBase } from "./types.js";

/** The field a column is ordered by: its own, else its id. */
export default function readColumnField({
  field,
  id,
}: Pick<ColumnBase, "field" | "id">): string {
  return field ?? id;
}

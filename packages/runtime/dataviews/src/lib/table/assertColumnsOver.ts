import type { AnyDataViewsProvider } from "../provider/index.js";
import readColumnRegistry from "./readColumnRegistry.js";

/**
 * Throw where a renderer's columns are not a list `declareColumns` made over
 * the renderer's own collection. A list written by hand, a copy of a declared
 * one and anything that is no list are all unknown, and refused: only the
 * declared list itself carries its collection. One declared over another
 * collection is refused by that collection's fields.
 *
 * @note Impure: reads the registry `declareColumns` writes.
 *
 * @param columns - What a renderer was given as its columns.
 * @param collection - The renderer's own collection.
 * @param part - The renderer's name, for the message.
 * @throws When `declareColumns` did not make the columns, or made them over
 * another collection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function assertColumnsOver(
  columns: unknown,
  collection: AnyDataViewsProvider["collection"],
  part: string,
): void {
  const declared =
    typeof columns === "object" && columns !== null
      ? readColumnRegistry().get(columns)
      : undefined;
  if (declared === undefined) {
    throw new Error(
      `${part} was given columns that createColumns did not make; declare them with createColumns, and hand over that list itself, not a copy`,
    );
  }
  if (declared === collection) return;
  const names = declared.schema.fieldNames
    .map((name) => `"${name}"`)
    .join(", ");
  throw new Error(
    `${part} was given columns declared over another collection, of fields ${names}`,
  );
}

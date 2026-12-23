import type { Collection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import readColumnRegistry from "./readColumnRegistry.js";

/**
 * Throw where columns came from `declareColumns` over another collection
 * than the renderer's own, naming that collection by its fields. A list
 * written by hand carries no collection, and is not checked.
 *
 * @note Impure: reads the registry `declareColumns` writes.
 *
 * @param columns - The columns a renderer was given.
 * @param collection - The renderer's own collection.
 * @param part - The renderer's name, for the message.
 * @throws When the columns were declared over another collection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function assertColumnsOver<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  columns: readonly object[],
  collection: Collection<TFields, TRow>,
  part: string,
): void {
  const declared = readColumnRegistry().get(columns);
  if (declared === undefined || declared === collection) return;
  const names = declared.schema.fieldNames
    .map((name) => `"${name}"`)
    .join(", ");
  throw new Error(
    `${part} was given columns declared over another collection, of fields ${names}`,
  );
}

import { assertInvariant } from "../assertion/index.js";
import type { Collection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import assertOneRowHeader from "./assertOneRowHeader.js";
import readColumnRegistry from "./readColumnRegistry.js";
import type { ColumnBase, ColumnIdentity } from "./types.js";

/**
 * Check and freeze a list of columns, for a binding's `createColumns` to
 * hand on: ids unique, an extra column's id no field of the collection, one
 * row header at most. `id` defaults to `field`, and a member given as
 * undefined is left out. The list remembers its collection, which
 * `assertColumnsOver` compares: hand a renderer the list itself, not a
 * copy. Being frozen, it takes nothing later: put what a binding hangs on it in
 * a map of its own, keyed by the list.
 *
 * @note Impure: records the list against its collection.
 *
 * @param collection - The collection the columns show.
 * @param columns - The columns, in declared order.
 * @returns The frozen list, each column frozen and under its id.
 * @throws When two columns share an id, an extra column's id names a field,
 * or two columns head the row.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function declareColumns<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  const TColumn extends Omit<ColumnBase, "id" | "field"> &
    ColumnIdentity<TFields>,
>(
  collection: Collection<TFields, TRow>,
  columns: readonly TColumn[],
): readonly (TColumn & { readonly id: string })[] {
  const ids = new Set<string>();
  const declared = Object.freeze(
    columns.map((column) => {
      const id = assertInvariant<string>(
        column.id ?? column.field,
        "a column has a field or an id",
      );
      if (ids.has(id)) {
        throw new Error(
          `createColumns names two columns "${id}"; give the second an id of its own`,
        );
      }
      ids.add(id);
      if (
        column.field === undefined &&
        collection.schema.findField(id) !== undefined
      ) {
        throw new Error(
          `createColumns names an extra column "${id}", a field of the collection; give it the field or another id`,
        );
      }
      const held: TColumn & { readonly id: string } = { ...column, id };
      for (const [name, member] of Object.entries(held)) {
        if (member === undefined) Reflect.deleteProperty(held, name);
      }
      Object.freeze(held);
      return held;
    }),
  );
  assertOneRowHeader(declared);
  readColumnRegistry().set(declared, collection);
  return declared;
}

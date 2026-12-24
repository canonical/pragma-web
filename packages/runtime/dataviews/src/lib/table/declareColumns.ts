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
 * copy.
 *
 * Being frozen, the list takes nothing later. What a binding hangs on it,
 * such as a component that draws one of its cells, is given here as `added`
 * and put on the list before it is frozen, so there is one list and no
 * second one beside it. Each addition is a member of the list that no walk
 * over it lists: not enumerable, and not writable. The additions are the
 * named members of a plain object, each its own.
 *
 * @note Impure: records the list against its collection.
 *
 * @param collection - The collection the columns show.
 * @param columns - The columns, in declared order.
 * @param added - What the binding adds to the list, by member name.
 * @returns The frozen list, each column frozen and under its id, with the
 * additions as its members.
 * @throws When two columns share an id, an extra column's id names a field,
 * two columns head the row, or an addition is one the list cannot hold as
 * promised: named as a member the list already has, such as `length` or
 * `map`, or as a place in it, such as `0`; under a symbol; or inherited by
 * the object given rather than its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function declareColumns<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  const TColumn extends Omit<ColumnBase, "id" | "field"> &
    ColumnIdentity<TFields>,
  TAdded extends object = object,
>(
  collection: Collection<TFields, TRow>,
  columns: readonly TColumn[],
  added?: TAdded,
): readonly (TColumn & { readonly id: string })[] & Readonly<TAdded> {
  const ids = new Set<string>();
  const declared = columns.map((column) => {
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
  });
  assertOneRowHeader(declared);
  const additions = added ?? {};
  const inherited = Object.getPrototypeOf(additions);
  if (inherited !== Object.prototype && inherited !== null) {
    throw new Error(
      "createColumns adds what a plain object holds to its list, and this one inherits members; give it an object literal",
    );
  }
  for (const name of Reflect.ownKeys(additions)) {
    if (typeof name === "symbol") {
      throw new Error(
        `createColumns adds ${String(name)} to its list, which takes names alone; give it a name`,
      );
    }
    if (/^(?:0|[1-9]\d*)$/.test(name)) {
      throw new Error(
        `createColumns adds "${name}" to its list, where a column goes; give it another name`,
      );
    }
    if (name in declared) {
      throw new Error(
        `createColumns adds "${name}" to its list, which every list already has; give it another name`,
      );
    }
    Object.defineProperty(declared, name, {
      value: Reflect.get(additions, name),
    });
  }
  const list = Object.freeze(declared);
  readColumnRegistry().set(list, collection);
  // Each addition was just defined on the list, under its own name.
  return list as typeof list & Readonly<TAdded>;
}

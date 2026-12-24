import type {
  Collection,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { AnyColumn, DeclaredColumns, NoExtra, ValuesOf } from "./types.js";

/**
 * Declare the columns over a collection, once, at module scope. There is one
 * list: the core checks it and freezes it with `Content` on it, so what a
 * column draws is given in the markup, by the list's own `Content`.
 *
 * @param config - The collection the columns show, and the columns in their
 * declared order.
 * @returns The list a table takes as `columns`: the list itself, never a
 * copy, which carries neither its collection nor `Content`.
 * @throws When two columns share an id, an extra column's id names a field,
 * or two columns head the rows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  const TColumns extends readonly AnyColumn<TFields>[],
>(config: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: TColumns & NoExtra<TColumns>;
}): DeclaredColumns<TRow, ValuesOf<TFields, TRow, TColumns[number]>>;

export default createColumns;

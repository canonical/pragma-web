import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { DeclaredColumns, TypedColumn } from "./types.js";

/**
 * Declare the columns over a collection, once, at module scope: a new list on
 * every render draws the table again. It is the one place where fields, values
 * and records are checked while compiling; no template checks them.
 *
 * @param config - The collection the columns show, and the columns in their
 * declared order.
 * @returns The list a table takes as `columns`, frozen by the core, which
 * remembers the collection it was declared over: hand a table the list itself,
 * never a copy.
 * @throws When two columns share an id, an extra column's id names a field,
 * or two columns head the rows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(config: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TRow>;

export default createColumns;

import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { declareColumns } from "@canonical/dataviews-core/bindings";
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
export default function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  collection,
  columns,
}: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TRow> {
  // The brand is the core's word that it checked the list: only this call
  // gives it, so the cast says what the core has just done.
  return declareColumns(
    collection,
    columns,
  ) as unknown as DeclaredColumns<TRow>;
}

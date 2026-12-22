import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { DataTableColumn, DeclaredColumns, TypedColumn } from "./types.js";

/** Declare a table's columns over the collection they show. Pure. */
export default function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  columns,
}: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TFields, TRow> {
  return Object.freeze(
    columns.map((column) =>
      Object.freeze({ ...column, id: column.id ?? column.field }),
    ),
  ) as readonly DataTableColumn<never>[] as unknown as DeclaredColumns<
    TFields,
    TRow
  >;
}

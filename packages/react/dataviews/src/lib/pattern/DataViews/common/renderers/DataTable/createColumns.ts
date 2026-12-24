import type {
  Collection,
  FieldNameOf,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  declareColumns,
  type FieldValueOf,
} from "@canonical/dataviews-core/bindings";
import type { FunctionComponent, ReactNode } from "react";
import type { DisplayFieldCellProps } from "../../../../../common/index.js";
import type { DataTableColumn } from "./common/index.js";
import type { DeclaredColumns } from "./types.js";

/** The members every column takes, whatever it shows. */
type ColumnMembers<TRow extends object> = Omit<
  DataTableColumn<TRow>,
  "id" | "field" | "header" | "cell"
>;

/** One declared column over one field, its content typed by that field. */
type TypedColumnOf<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TName extends FieldNameOf<TFields>,
> = ColumnMembers<TRow> & {
  /** The collection field the column shows. */
  readonly field: TName;
  /**
   * The column's heading only, the field's label where left out: filters,
   * the sort panel and announcements say the label whatever the heading is.
   */
  readonly header?: ReactNode;
  /** The column's identity; the field's name unless two columns show it. */
  readonly id?: string;
  /** The column's own content, handed its field's value at its type. */
  readonly cell?: FunctionComponent<
    DisplayFieldCellProps<FieldValueOf<TFields, TRow, TName>, TRow>
  >;
};

/** A column over no field of the collection, drawing its record. */
type ExtraColumn<TRow extends object> = ColumnMembers<TRow> & {
  readonly field?: never;
  /** The column's identity. */
  readonly id: string;
  /** The column's heading. */
  readonly header: ReactNode;
  /** The column's content, handed the record, and no value: it has no field. */
  readonly cell: FunctionComponent<DisplayFieldCellProps<undefined, TRow>>;
};

/** One declared column over whichever of the collection's fields it shows. */
type TypedColumn<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> =
  | {
      [TName in FieldNameOf<TFields>]: TypedColumnOf<TFields, TRow, TName>;
    }[FieldNameOf<TFields>]
  | ExtraColumn<TRow>;

/**
 * Declare a table's columns over the collection they show: a frozen list
 * whose columns name the collection's fields, each content typed by its
 * field, and extra columns that name an id and draw their record. `id`
 * defaults to the field.
 *
 * `import { createColumns } from "@canonical/dataviews-react";`
 *
 * @throws When two columns share an id, an extra column's id names a field
 * of the collection, or two columns head the rows.
 *
 * @note Impure: records the list against its collection in the column
 * registry.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  collection,
  columns,
}: {
  /** The collection the columns show. */
  readonly collection: Collection<TFields, TRow>;
  /** The columns, in declared order. */
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TRow> {
  // The brand is type-only, and this list is the one it proves. The renderer
  // hands each cell its own field's value.
  return declareColumns(collection, columns) as DeclaredColumns<TRow>;
}

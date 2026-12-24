/** Columns: what the table shows of a record, and how each cell is drawn. */

import type {
  Applicability,
  FieldNameOf,
  ReadonlyChannel,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  ColumnBase,
  FieldValueOf,
} from "@canonical/dataviews-core/bindings";
import type { TemplateResult } from "lit";
import type { Renderable } from "../types.js";

/**
 * What a cell function is handed.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DisplayFieldCellProps<
  TValue = unknown,
  TRow extends object = RowRecord,
> = {
  /** The field's value; undefined where the field does not apply. */
  readonly value: TValue;
  /** The whole record. */
  readonly record: TRow;
  /** Whether the field applies to the record's type. */
  readonly applicability: Applicability;
  /**
   * Whether this row is selected, in the table's own provider. A channel, not a
   * value: selecting a row draws no cell again. Draw it with `observe`.
   */
  readonly selected: ReadonlyChannel<boolean>;
  /** The row's stable identity. */
  readonly rowId: string;
  /** The column's id. */
  readonly columnId: string;
};

/**
 * One column as the table draws it: the core's, its heading and its cell.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataTableColumn<TRow extends object = RowRecord> = ColumnBase & {
  /**
   * The heading; the field's label when left out. Filters, the sort panel and
   * announcements say that label, whatever this is.
   */
  readonly header?: string | TemplateResult | undefined;
  /**
   * Draws the cell, in the table's shadow root: mark an element with `part` to
   * style it from the page. It is handed its field's value, and undefined by a
   * column over no field.
   */
  readonly cell?:
    | ((props: DisplayFieldCellProps<unknown, TRow>) => Renderable)
    | undefined;
};

/** The brand of a list `createColumns` returned; never exported. */
declare const declaredOver: unique symbol;

/**
 * A list `createColumns` returned over records `TRow`. An element knows no
 * record type and takes any such list, as `DeclaredColumns<never>`, and nothing
 * else: a list written by hand is refused where it is written, and where no
 * compiler looks the core refuses it when the table draws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DeclaredColumns<TRow extends object> =
  readonly DataTableColumn<TRow>[] & {
    readonly [declaredOver]: (row: TRow) => void;
  };

/** What a column takes, whatever it shows. */
type ColumnOptions = Omit<DataTableColumn, "id" | "field" | "header" | "cell">;

/** A column over one field, whose cell is handed that field's value. */
type FieldColumn<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TName extends FieldNameOf<TFields>,
> = ColumnOptions & {
  readonly field: TName;
  readonly header?: string | TemplateResult | undefined;
  /** The field's name when left out: given where two columns show one field. */
  readonly id?: string | undefined;
  readonly cell?:
    | ((
        props: DisplayFieldCellProps<FieldValueOf<TFields, TRow, TName>, TRow>,
      ) => Renderable)
    | undefined;
};

/**
 * A column over no field: it brings its own id, heading and cell. There is no
 * field, so the cell is handed no value, and draws from the record.
 */
type ExtraColumn<TRow extends object> = ColumnOptions & {
  readonly field?: undefined;
  readonly id: string;
  readonly header: string | TemplateResult;
  readonly cell: (props: DisplayFieldCellProps<undefined, TRow>) => Renderable;
};

/** One column as `createColumns` takes it. */
export type TypedColumn<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> =
  | {
      [TName in FieldNameOf<TFields>]: FieldColumn<TFields, TRow, TName>;
    }[FieldNameOf<TFields>]
  | ExtraColumn<TRow>;

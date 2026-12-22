/**
 * Columns: what the table shows of a record. A list is data, frozen and
 * checked where it is declared; what a cell draws is given in the markup, by
 * the list's own `Content`.
 */
import type {
  Applicability,
  Collection,
  FieldNameOf,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ColumnSizing } from "@canonical/dataviews-core/bindings";
import type { Snippet } from "svelte";
import type { Mounted, Options } from "./component.js";
import type { FieldValueOf } from "./coreAdditions.js";

/**
 * What a cell is handed: React's five members, and `selected`. Every member is
 * a getter: read it, never copy it.
 */
export type DisplayFieldCellProps<
  TValue = unknown,
  TRow extends object = RowRecord,
> = {
  /** The field's value; undefined where the field does not apply. */
  readonly value: TValue;
  /** The whole record. Reading it redraws the cell when any field moves. */
  readonly record: TRow;
  /** Whether the field applies to the record's type. */
  readonly applicability: Applicability;
  /** Whether the row is selected; React reads it with `useDataViewsCell`. */
  readonly selected: boolean;
  readonly rowId: string;
  readonly columnId: string;
};

/** What a header is handed: the heading it stands in for, as text. */
export type DataTableHeaderProps = {
  readonly columnId: string;
  /** The column's `header`, else its field's label. */
  readonly text: string;
};

/** What every column takes, whatever it shows. */
export type ColumnOptions = {
  /** Declared sizing; flexible with a 96px minimum by default. */
  readonly sizing?: ColumnSizing | undefined;
  /** Whether the viewer may hide the column; true by default. */
  readonly hideable?: boolean | undefined;
  readonly sortable?: boolean | undefined;
  readonly resizable?: boolean | undefined;
  /** Heads and names each row. At most one column; never hidden. */
  readonly rowHeader?: boolean | undefined;
};

/** One column as a renderer reads it. */
export type DataTableColumn = ColumnOptions & {
  readonly id: string;
  /** The heading as text; it also names the column in the settings menu. */
  readonly header?: string | undefined;
  readonly field?: string | undefined;
};

type FieldColumn<TName extends string> = ColumnOptions & {
  readonly field: TName;
  readonly header?: string | undefined;
  /** The field's name unless two columns show it. */
  readonly id?: string | undefined;
};

/** A column over no field, drawing its record: it needs content with a cell. */
type ExtraColumn = ColumnOptions & {
  readonly field?: undefined;
  readonly id: string;
  readonly header: string;
};

export type AnyColumn<TFields extends readonly SchemaFieldDefinition[]> =
  FieldColumn<FieldNameOf<TFields>> | ExtraColumn;

/** Refuses, where it is written, an option columns do not take. */
export type NoExtra<TColumns> = {
  readonly [TAt in keyof TColumns]: {
    readonly [TKey in keyof TColumns[TAt]]: TKey extends keyof DataTableColumn
      ? TColumns[TAt][TKey]
      : never;
  };
};

type IdOf<TColumn> = TColumn extends { readonly id: infer TId extends string }
  ? TId
  : TColumn extends { readonly field: infer TName extends string }
    ? TName
    : never;

/** The value each column hands its cell, keyed by the column's id. */
export type ValuesOf<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TColumn,
> = {
  readonly [TEach in TColumn as IdOf<TEach>]: TEach extends {
    readonly field: infer TName extends string;
  }
    ? FieldValueOf<TFields, TRow, TName & FieldNameOf<TFields>>
    : undefined;
};

/** The brand of a declared list; never exported. */
declare const declaredOver: unique symbol;

/**
 * A list `createColumns` returned, carrying its records and its values. Two
 * tables may show one list; each takes its own content.
 */
export type DeclaredColumns<
  TRow extends object = RowRecord,
  TValues extends object = object,
> = readonly DataTableColumn[] & {
  readonly [declaredOver]: { readonly row: TRow; readonly values: TValues };
  /** What one of these columns draws: `<columns.Content column="status">`. */
  readonly Content: DataTableColumnContentComponent<TRow, TValues>;
};

/**
 * Declare the columns over a collection. Called at module scope.
 *
 * @throws When two columns share an id, an extra column's id names a field,
 * or two columns head the rows.
 */
export type CreateColumns = <
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  const TColumns extends readonly AnyColumn<TFields>[],
>(config: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: TColumns & NoExtra<TColumns>;
}) => DeclaredColumns<TRow, ValuesOf<TFields, TRow, TColumns[number]>>;

export type DataTableColumnContentProps<
  TRow extends object,
  TValues extends object,
  TId extends keyof TValues & string,
> = {
  /** The column's id. Changed, the content moves to the other column. */
  column: TId;
  /** The cell's content, in place of the value as text. */
  cell?: Snippet<[DisplayFieldCellProps<TValues[TId], TRow>]> | undefined;
  /** The header's content, in place of the heading's text. */
  header?: Snippet<[DataTableHeaderProps]> | undefined;
};

/**
 * What one column draws. It renders no element of its own.
 *
 * Of two contents for one column, the one that started last draws; when it
 * goes, the other draws again. So content may be swapped by `{#if}` or
 * `{#key}`.
 *
 * @throws Outside a table, or inside one that shows another list.
 */
export type DataTableColumnContentComponent<
  TRow extends object,
  TValues extends object,
> = new <TId extends keyof TValues & string>(
  options: Options<DataTableColumnContentProps<TRow, TValues, TId>>,
) => Mounted<DataTableColumnContentProps<TRow, TValues, TId>>;

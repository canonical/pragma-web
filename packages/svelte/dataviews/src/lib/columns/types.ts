/**
 * Columns: what the table shows of a record. A list is data, frozen and
 * checked where it is declared; what a cell draws is given in the markup.
 */

import type {
  Applicability,
  FieldNameOf,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  ColumnBase,
  FieldValueOf,
} from "@canonical/dataviews-core/bindings";
import type { Snippet } from "svelte";
import type { Mounted, Options, Rendered } from "../types.js";

/**
 * What a cell's snippet is handed. Every member is a getter: read it where it
 * is drawn, never copy it.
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
  /** The whole record. Reading it redraws the cell when any field moves. */
  readonly record: TRow;
  /** Whether the field applies to the record's type. */
  readonly applicability: Applicability;
  /** Whether the row is selected. */
  readonly selected: boolean;
  /** The row's stable identity. */
  readonly rowId: string;
  /** The column's id. */
  readonly columnId: string;
};

/**
 * What a header's snippet is handed: the heading it stands in for.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataTableHeaderProps = {
  /** The column's id. */
  readonly columnId: string;
  /** The column's `header`, else its field's label. */
  readonly text: string;
};

/**
 * One column as the table reads it: the core's, and its heading as text.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataTableColumn = ColumnBase & {
  /**
   * The heading, which also names the column in the settings menu. Filters, the
   * sort panel and announcements say the field's label, whatever this is.
   */
  readonly header?: string | undefined;
};

/** What a column takes, whatever it shows. */
type ColumnOptions = Omit<DataTableColumn, "id" | "field" | "header">;

/** A column over a field. */
type FieldColumn<TName extends string> = ColumnOptions & {
  readonly field: TName;
  /** The heading; the field's label when left out. */
  readonly header?: string | undefined;
  /** The field's name when left out: given where two columns show one field. */
  readonly id?: string | undefined;
};

/** A column over no field, drawing its record: it needs a cell of its own. */
type ExtraColumn = ColumnOptions & {
  readonly field?: undefined;
  readonly id: string;
  readonly header: string;
};

/** One column as `createColumns` takes it. */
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

/** The id a column goes by: its own, else its field's name. */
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
    readonly field: infer TName extends FieldNameOf<TFields>;
  }
    ? FieldValueOf<TFields, TRow, TName>
    : undefined;
};

/** The brand of a list `createColumns` returned; never exported. */
declare const declaredOver: unique symbol;

/**
 * A list `createColumns` returned, over records `TRow`, whose columns hand
 * their cells `TValues`. It is one list: the core checks and freezes it with
 * `Content` on it, as a member no walk over the list meets, and remembers the
 * collection it was declared over. A table takes that list itself, never a
 * copy. Two tables may show one list; each takes its own content.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DeclaredColumns<
  TRow extends object = RowRecord,
  TValues extends object = object,
> = readonly DataTableColumn[] &
  Readonly<{
    /** What one of these columns draws: `<columns.Content column="status">`. */
    Content: DataTableColumnContentComponent<TRow, TValues>;
  }> & {
    readonly [declaredOver]: { readonly row: TRow; readonly values: TValues };
  };

/**
 * Props of `columns.Content`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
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
 * What one column draws. It renders no element of its own. Of two contents
 * for one column the one that started last draws, and when it goes the other
 * draws again, so content may be swapped by `{#if}` or `{#key}`.
 *
 * @throws Outside a table, or inside one that shows another list.
 */
export type DataTableColumnContentComponent<
  TRow extends object,
  TValues extends object,
> = {
  new <TId extends keyof TValues & string>(
    options: Options<DataTableColumnContentProps<TRow, TValues, TId>>,
  ): Mounted<DataTableColumnContentProps<TRow, TValues, TId>>;
  <TId extends keyof TValues & string>(
    internals: unknown,
    props: DataTableColumnContentProps<TRow, TValues, TId>,
  ): Rendered;
};

/** What one `Content` draws for its column, read as it changes. */
export type ColumnContent = {
  readonly column: string;
  // biome-ignore lint/suspicious/noExplicitAny: each column's cell takes its own value and record, which only the list's types know
  readonly cell?: Snippet<[DisplayFieldCellProps<any, any>]> | undefined;
  readonly header?: Snippet<[DataTableHeaderProps]> | undefined;
};

/** Where a table keeps what its columns draw. */
export type ContentRegistry = {
  /** The list the table shows: content of another list is refused. */
  readonly columns: unknown;
  /** Add one content; the answer takes it away again. */
  readonly register: (content: ColumnContent) => () => void;
};

import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { ColumnBase } from "@canonical/dataviews-core/bindings";

/** What a custom cell is given: its typed value and the whole record. */
export type CellContent<TRow, TField extends keyof TRow> = {
  readonly value: TRow[TField];
  readonly record: TRow;
  readonly rowId: string;
  /** This row's alone: draw it with `observe`. */
  readonly selected: ReadonlyChannel<boolean>;
};

/** One column: a field of the row, its header, and how its cell is drawn. */
export type DataTableColumn<TRow extends object> = {
  readonly [TField in keyof TRow & string]: {
    readonly field: TField;
    readonly header: string;
    readonly sortable?: boolean;
    /** Draws the cell; anything Lit renders. Left out, the value's text. */
    readonly cell?: (cell: CellContent<TRow, TField>) => unknown;
    /** The other option tried: a named slot per cell, filled by the page. */
    readonly slotted?: boolean;
  };
}[keyof TRow & string];

/** A column whose row type the element no longer knows. */
export type AnyColumn = Omit<ColumnBase, "id"> & {
  /** The field's name when left out. */
  readonly id?: string;
  /** The field's label when left out. */
  readonly header?: string;
  // biome-ignore lint/suspicious/noExplicitAny: the element is not generic at run time
  readonly cell?: (cell: any) => unknown;
  readonly slotted?: boolean;
};

/** A column as the table draws it: under its id, its heading a text. */
export type DrawnColumn = Omit<AnyColumn, "id" | "header"> & {
  readonly id: string;
  readonly header: string;
};

/** One filter the filters element draws: a closed set of options. */
export type ChoiceFilter = {
  readonly field: string;
  readonly options: readonly string[];
};

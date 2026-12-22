import type { ReadonlyChannel } from "@canonical/dataviews-core";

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
export type AnyColumn = {
  readonly field: string;
  readonly header: string;
  readonly sortable?: boolean;
  // biome-ignore lint/suspicious/noExplicitAny: the element is not generic at run time
  readonly cell?: (cell: any) => unknown;
  readonly slotted?: boolean;
};

/** One filter the filters element draws: a closed set of options. */
export type ChoiceFilter = {
  readonly field: string;
  readonly label: string;
  readonly options: readonly string[];
};

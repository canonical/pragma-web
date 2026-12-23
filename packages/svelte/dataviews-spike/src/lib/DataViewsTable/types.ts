import type { RowRecord } from "@canonical/dataviews-core";
import type {
  ColumnControls,
  SortControls,
} from "@canonical/dataviews-core/bindings";
import type { DataTableColumn } from "../../types/api/columns.js";

/** One column with its heading as text. */
export type HeadedColumn = DataTableColumn & { readonly header: string };

/** The table's column machine. */
export type TableColumns = ColumnControls<HeadedColumn>;

type StateOf<TMachine extends { readonly state: { get(): unknown } }> =
  ReturnType<TMachine["state"]["get"]>;

// The core exports the machines, not the parts of their states.
export type ColumnChange = Parameters<TableColumns["change"]>[1];
export type ColumnSetting = StateOf<TableColumns>["settings"][number];
export type SortPlace = NonNullable<
  ReturnType<StateOf<SortControls>["places"]["get"]>
>;

export type GetRowLabel<TRow extends object = RowRecord> = (
  row: TRow,
  rowId: string,
) => string;

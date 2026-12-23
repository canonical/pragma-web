import type { RowRecord } from "@canonical/dataviews-core";
import type {
  ColumnControls,
} from "@canonical/dataviews-core/bindings";
import type { DataTableColumn } from "../../types/api/columns.js";

/** One column with its heading as text. */
export type HeadedColumn = DataTableColumn & { readonly header: string };

/** The table's column machine. */
export type TableColumns = ColumnControls<HeadedColumn>;

export type GetRowLabel<TRow extends object = RowRecord> = (
  row: TRow,
  rowId: string,
) => string;

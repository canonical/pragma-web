import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ConnectedColumns } from "../../../types.js";
import type { DataTableColumn, DataTableProps } from "../DataTable/index.js";

/**
 * Props of the connected table: the table's own, less what the enclosing
 * root supplies — the provider, and the words its parts speak. Columns from
 * `createColumns` type `TRow`; plain columns read `RowRecord`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsTableProps<TRow extends object = RowRecord> = Omit<
  DataTableProps<readonly SchemaFieldDefinition[], NoInfer<TRow>>,
  "provider" | "messages" | "labels" | "columns"
> & {
  /** The columns, in declared order. */
  readonly columns: ConnectedColumns<TRow, DataTableColumn<NoInfer<TRow>>>;
};

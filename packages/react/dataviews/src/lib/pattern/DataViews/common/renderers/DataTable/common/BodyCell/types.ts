import type { Applicability } from "@canonical/dataviews-core";
import type { RowChannels } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";
import type { DataTableColumn } from "../types.js";

type OwnProps<TRow extends object> = {
  /** The row's channels, from the table's row scopes. */
  readonly channels: RowChannels<TRow>;
  /** The column the cell draws. */
  readonly column: DataTableColumn<TRow>;
  /** The column's field on the record; undefined for a column over none. */
  readonly field: string | undefined;
  /** Whether a field applies to a record. */
  readonly readApplicability: (field: string, row: TRow) => Applicability;
};

/** Props of one body cell: its own, and the native props of a table cell. */
export type BodyCellProps<TRow extends object> = OwnProps<TRow> &
  Omit<ComponentProps<"th">, keyof OwnProps<TRow> | "children" | "scope">;

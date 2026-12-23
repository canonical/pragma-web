import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ProviderProps } from "../../../types.js";
import type { ScopedDataTableProps } from "../DataTable/index.js";

/**
 * Props of the table, inside a root or over a provider of its own: the
 * frame's, less `children`, `role` and the ARIA naming the table takes from
 * `label`. `className` and `style` merge with the frame's own; the
 * `<table>`'s attributes go in `tableProps`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsTableProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Omit<
  ScopedDataTableProps<TFields, TRow>,
  "provider" | "messages" | "names" | "announce" | "announcer"
> &
  ProviderProps<TFields, TRow>;

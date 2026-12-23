import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ScopedPaginationBarProps } from "../../../../../subcomponent/PaginationBar/index.js";
import type { ProviderProps } from "../../../types.js";

/**
 * Props of the pagination part: the bar's own, and a `provider` with its
 * words, or neither inside a root.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsPaginationProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Omit<
  ScopedPaginationBarProps<TFields, TRow>,
  "provider" | "messages" | "names"
> &
  ProviderProps<TFields, TRow>;

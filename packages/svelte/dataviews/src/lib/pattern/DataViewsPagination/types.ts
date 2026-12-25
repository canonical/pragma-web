import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Naming, NativeProps, ProviderProps } from "../../types.js";

/**
 * Props of the pagination, inside a root or over a provider of its own. It is
 * placed beside the table, not in it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsPaginationProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = ProviderProps<TFields, TRow> & {
  /**
   * The navigation landmark's accessible name; the messages' `pagination` by
   * default.
   */
  label?: string | undefined;
  /**
   * The page sizes offered; 50, 75 and 100 by default. The applied size is
   * always among them, so the control can never misreport the window it is
   * describing.
   */
  sizes?: readonly number[] | undefined;
} & NativeProps<"nav", Naming | "role">;

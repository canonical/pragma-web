import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  Mounted,
  Naming,
  NativeProps,
  Options,
  ProviderProps,
  Rendered,
} from "../../types.js";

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
  /** The landmark's name; the messages' `pagination` by default. */
  label?: string | undefined;
  /** The page sizes offered; 50, 75 and 100 by default. */
  sizes?: readonly number[] | undefined;
} & NativeProps<"nav", Naming | "role">;

/** The pagination, inferring its fields and records from `provider`. */
export type DataViewsPaginationComponent = {
  new <
    TFields extends readonly SchemaFieldDefinition[],
    TRow extends object = RowRecord,
  >(
    options: Options<DataViewsPaginationProps<TFields, TRow>>,
  ): Mounted<DataViewsPaginationProps<TFields, TRow>>;
  <
    TFields extends readonly SchemaFieldDefinition[],
    TRow extends object = RowRecord,
  >(
    internals: unknown,
    props: DataViewsPaginationProps<TFields, TRow>,
  ): Rendered;
};

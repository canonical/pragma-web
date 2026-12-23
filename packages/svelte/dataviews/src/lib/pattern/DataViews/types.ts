import type {
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { Mounted, Options, Rendered, WordsProps } from "../../types.js";

/**
 * Props of the root. It takes no attributes, having no element of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = WordsProps<TFields> & {
  /** Made by `createDataViewsProvider`, and kept out of `$state`. */
  provider: DataViewsProvider<TFields, TRow>;
  /** The parts, and whatever stands between them. */
  children?: Snippet | undefined;
};

/** The root, inferring its fields and records from `provider`. */
export type DataViewsComponent = {
  new <
    TFields extends readonly SchemaFieldDefinition[],
    TRow extends object = RowRecord,
  >(
    options: Options<DataViewsProps<TFields, TRow>>,
  ): Mounted<DataViewsProps<TFields, TRow>>;
  <
    TFields extends readonly SchemaFieldDefinition[],
    TRow extends object = RowRecord,
  >(
    internals: unknown,
    props: DataViewsProps<TFields, TRow>,
  ): Rendered;
};

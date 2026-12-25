import type {
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { WordsProps } from "../../types.js";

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
  /**
   * The provider made by `createDataViewsProvider` for this collection, kept
   * out of `$state`.
   */
  provider: DataViewsProvider<TFields, TRow>;
  /** The parts, and whatever stands between them; optional. */
  children?: Snippet | undefined;
};

/** The root: it puts a provider and the words in reach of its parts. */
import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { Mounted, Options } from "./component.js";

/** The words a root speaks. */
export type WordsProps<TFields extends readonly SchemaFieldDefinition[]> = {
  /** Any of the messages, over the English record. */
  messages?: Partial<DataViewsMessages> | undefined;
  /** The names of the collection's data, in the reader's language. */
  labels?: DataViewsLabels<TFields> | undefined;
};

/** Props of the root. It renders its children and one live region. */
export type DataViewsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = WordsProps<TFields> & {
  /** Made by `createDataViewsProvider`, and kept out of `$state`. */
  provider: DataViewsProvider<TFields, TRow>;
  children?: Snippet | undefined;
};

export type DataViewsComponent = new <
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  options: Options<DataViewsProps<TFields, TRow>>,
) => Mounted<DataViewsProps<TFields, TRow>>;

/**
 * Whose records a renderer or a pagination shows: the enclosing root's, or
 * those of a provider of its own, which wins and brings words of its own.
 *
 * @throws With neither a provider nor a root.
 */
export type ProviderProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> =
  | ({ provider: DataViewsProvider<TFields, TRow> } & WordsProps<TFields>)
  | {
      provider?: DataViewsProvider<TFields, TRow> | undefined;
      messages?: undefined;
      labels?: undefined;
    };

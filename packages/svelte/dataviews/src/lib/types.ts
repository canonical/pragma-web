/** What every component's types are written with. */

import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  Component,
  ComponentConstructorOptions,
  SvelteComponent,
} from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** An element's own attributes, less the ones the component keeps. */
export type NativeProps<
  TElement extends keyof SvelteHTMLElements,
  TKept extends PropertyKey = never,
> = Omit<SvelteHTMLElements[TElement], TKept | "children">;

// biome-ignore lint/suspicious/noExplicitAny: Svelte's own constraint on props
type AnyProps = Record<string, any>;

/** What constructs a component, as the compiler types a generic one. */
export type Options<TProps extends AnyProps> =
  ComponentConstructorOptions<TProps>;

/** One instance of a component, as the compiler types a generic one. */
export type Mounted<TProps extends AnyProps> = SvelteComponent<
  TProps,
  Record<string, never>
>;

/** What calling a component returns. */
export type Rendered = Record<string, never>;

/** A component that takes no type parameter and lets no prop be bound. */
export type Part<TProps extends AnyProps> = Component<TProps, Rendered, "">;

/** What names a part comes from its `label`, so no attribute contradicts it. */
export type Naming = "label" | "aria-label" | "aria-labelledby";

/** The words a root, or a part over a provider of its own, speaks. */
export type WordsProps<TFields extends readonly SchemaFieldDefinition[]> = {
  /**
   * The words drawn and announced, over the English record: any of them, or
   * all. A whole replacement annotated as `DataViewsMessages` fails to compile
   * while it misses one. Given another record, each part says its words where
   * it stands.
   */
  messages?: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, in the reader's language: the
   * records' noun, each field's label and each option's, over what the
   * collection declares.
   */
  labels?: DataViewsLabels<TFields> | undefined;
};

/**
 * Whose records a table or a pagination shows: the enclosing root's, or those
 * of a provider of its own, which wins and brings words of its own. Words
 * without a provider are refused.
 */
export type ProviderProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> =
  | ({
      /**
       * Made by `createDataViewsProvider`, and kept out of `$state`. It wins
       * over the root's. Left out, the enclosing root's is read.
       */
      provider: DataViewsProvider<TFields, TRow>;
    } & WordsProps<TFields>)
  | {
      provider?: DataViewsProvider<TFields, TRow> | undefined;
      messages?: undefined;
      labels?: undefined;
    };

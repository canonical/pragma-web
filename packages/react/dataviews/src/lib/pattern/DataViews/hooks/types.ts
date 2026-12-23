/**
 * Hook domain types for the DataViews domain: every hook's result, and its
 * props as a labelled tuple: required inputs positional, optional ones in a
 * trailing options object.
 */
import type {
  Collection,
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { FilterHandles } from "@canonical/dataviews-core/bindings";
import type {
  ContextOptions,
  DataViewsProps,
  ProviderProps,
} from "../types.js";

/**
 * What the root's state hook takes: the root's provider, then its words
 * and names.
 */
export type UseProviderStateProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [
  provider: DataViewsProvider<TFields, TRow>,
  options?: {
    readonly messages?: DataViewsProps<TFields, TRow>["messages"] | undefined;
    readonly labels?: DataViewsProps<TFields, TRow>["labels"] | undefined;
  },
];

/** What the root's state hook hands the root: the value its context carries. */
export type UseProviderStateResult = ContextOptions;

/** What `useDataViewsRoot` takes: the part's name, for the error outside a root. */
export type UseDataViewsRootProps = readonly [part: string];

/** What a connected part reads off the enclosing root: its value. */
export type UseDataViewsRootResult = ContextOptions;

/**
 * What `usePartScope` takes: the part's name, for its errors, then the
 * provider, words and names it was given, if any.
 */
export type UsePartScopeProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [
  part: string,
  options: {
    readonly [TName in keyof ProviderProps<TFields, TRow>]:
      | ProviderProps<TFields, TRow>[TName]
      | undefined;
  },
];

/**
 * What `usePartScope` returns: the root's provider, words, names and way to
 * speak, or a standalone part's own, with the ref to render its announcer by.
 */
export type UsePartScopeResult = Pick<
  ContextOptions,
  "provider" | "messages" | "names" | "announce"
> & {
  /** The ref of a standalone part's own announcer; absent inside a root. */
  readonly announcer?: ContextOptions["announcer"];
};

/** What the applied-search hook takes: the provider whose search it reads. */
export type UseAppliedSearchProps = readonly [
  provider: Pick<DataViewsProvider<readonly SchemaFieldDefinition[]>, "store">,
];

/** What the applied-search hook returns: the applied search, empty for none. */
export type UseAppliedSearchResult = string;

/**
 * What `useDataViews` takes: the module-scope collection the enclosing
 * root's provider was built over, the witness of the record's type.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseDataViewsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [collection: Collection<TFields, TRow>];

/**
 * The typed collection scope returned by useDataViews: the provider's own
 * members a child of a root may read and command, plus the root's filter
 * handles. Derived, so a signature is written once; `observe` is left out,
 * because the root observes for every child. The store is the whole
 * collection's: a command through it moves every other child's view of
 * the collection too.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseDataViewsResult<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<
  DataViewsProvider<TFields, TRow>,
  "collection" | "capabilities" | "store" | "views" | "refresh" | "runAction"
> & {
  /** This root's filter handles, one per field and legal operator. */
  readonly filters: FilterHandles<TFields>;
};

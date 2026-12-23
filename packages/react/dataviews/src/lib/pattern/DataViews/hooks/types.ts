/**
 * Hook domain types for the DataViews domain: every hook's result, and its
 * props as a labelled tuple: required inputs positional, optional ones in a
 * trailing options object.
 */
import type {
  Collection,
  DataViewsProvider,
  EmptyOr,
  FilterFeedback,
  FilterHandle,
  FilterHandles,
  PredicateOperand,
  PredicateOperator,
  RowRecord,
  SchemaFieldDefinition,
  SortTerm,
  SourceRefusal,
} from "@canonical/dataviews-core";
import type { RefCallback, RefObject, ToggleEvent } from "react";
import type { ContextOptions, DataViewsProps } from "../types.js";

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

/** What the applied-search hook takes: the provider whose search it reads. */
export type UseAppliedSearchProps = readonly [
  provider: Pick<DataViewsProvider<readonly SchemaFieldDefinition[]>, "store">,
];

/** What the applied-search hook returns: the applied search, empty for none. */
export type UseAppliedSearchResult = string;

/** What the applied-sort hook takes: the provider whose ordering it reads. */
export type UseAppliedSortProps = readonly [
  provider: Pick<DataViewsProvider<readonly SchemaFieldDefinition[]>, "store">,
];

/**
 * What the applied-sort hook returns: the applied terms, at one identity while
 * they read the same.
 */
export type UseAppliedSortResult = readonly SortTerm[];

/** What the restricted-fields hook takes: the provider whose query it reads. */
export type UseRestrictedFieldsProps = readonly [
  provider: Pick<DataViewsProvider<readonly SchemaFieldDefinition[]>, "store">,
];

/**
 * What the restricted-fields hook returns: how many predicates the applied
 * query holds on each field it restricts, at one identity while that reads
 * the same.
 */
export type UseRestrictedFieldsResult = ReadonlyMap<string, number>;

/** What the standing-operators hook reads: the provider whose query it reads. */
export type UseStandingOperatorsProps = readonly [
  provider: DataViewsProvider<readonly SchemaFieldDefinition[]>,
];

/**
 * What the standing-operators hook returns: the operators the applied query
 * holds a conjunct under on each field it restricts, each once, in the
 * query's order, at one identity while that reads the same.
 */
export type UseStandingOperatorsResult = ReadonlyMap<
  string,
  readonly PredicateOperator[]
>;

/**
 * What the More filters pin takes: the marks a pin is placed under, and the
 * fields shown by default, read as the disclosure opens.
 */
export type UseMoreFiltersPinProps = readonly [
  marks: string,
  listShownFields: () => readonly string[],
];

/** What the More filters pin returns. */
export type UseMoreFiltersPinResult = {
  /**
   * The fields placed outside while the disclosure is open; null while it is
   * closed, or when the marks moved since it opened.
   */
  readonly pinned: ReadonlySet<string> | null;
  /** The disclosure's element, read in the commit where the filters hydrate. */
  readonly detailsRef: RefObject<HTMLDetailsElement | null>;
  /**
   * The summary's ref: its activation places or releases the pin, opening
   * or closing the disclosure.
   */
  readonly summaryRef: RefCallback<HTMLElement>;
  /** Place or release the pin as the disclosure toggles some other way. */
  readonly handleToggle: (event: ToggleEvent<HTMLDetailsElement>) => void;
};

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

/**
 * What `useDataViewsFilter` takes: the collection witness, then the filtered
 * field and its operator, both checked against the collection's schema.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseDataViewsFilterProps<
  TFields extends readonly SchemaFieldDefinition[],
  TField extends keyof FilterHandles<TFields> & string,
  TOperator extends keyof FilterHandles<TFields>[TField] & PredicateOperator,
  TRow extends object = RowRecord,
> = readonly [
  collection: Collection<TFields, TRow>,
  field: TField,
  operator: TOperator,
];

/**
 * What `useDataViewsFilter` returns: one filter of the root, read and edited.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseDataViewsFilterResult<TApplied> = {
  /** The text in the filter's input, as last edited. */
  readonly input: string;
  /** The filter's applied semantic value, or empty when no predicate stands. */
  readonly applied: EmptyOr<TApplied>;
  /** What the control shows beside its input: applied, incomplete, or why not. */
  readonly feedback: FilterFeedback;
  /** Edit through the input; an edit that cannot apply keeps the standing predicate. */
  readonly edit: (input: string) => void;
  /** Set the semantic operands directly, as a multi-value control does. */
  readonly set: (
    operands: readonly PredicateOperand[],
  ) => readonly SourceRefusal[];
  /** Remove the filter's predicate, distinct from an empty edit. */
  readonly clear: () => readonly SourceRefusal[];
};

/** What `useFilterHandle` takes: the filter handle it binds to. */
export type UseFilterHandleProps<TApplied> = readonly [
  handle: FilterHandle<TApplied>,
];

/** What `useFilterHandle` returns: one filter handle, read and edited. */
export type UseFilterHandleResult<TApplied> =
  UseDataViewsFilterResult<TApplied>;

/** The scope of a root: what an application reads and edits. */
import type {
  Collection,
  DataViewsProvider,
  DisplayStatus,
  EmptyOr,
  FilterFeedback,
  FilterHandle,
  FilterHandles,
  PredicateOperand,
  QueryState,
  ReadonlyChannel,
  ResetConfig,
  RowModel,
  RowRecord,
  SchemaFieldDefinition,
  SelectionState,
  SourceRefusal,
} from "@canonical/dataviews-core";
import type { CleanStore } from "./coreAdditions.js";

/** One filter. `input` is settable, so a control binds it directly. */
export type ScopeFilter<TApplied> = {
  /** The text in the input as last edited; setting it runs `edit`. */
  input: string;
  /** The applied value, or empty while no predicate stands. */
  readonly applied: EmptyOr<TApplied>;
  readonly feedback: FilterFeedback;
  /** Set the operands, as a control of several values does. */
  readonly set: (
    operands: readonly PredicateOperand[],
  ) => readonly SourceRefusal[];
  readonly clear: () => readonly SourceRefusal[];
};

/** One filter per field and legal operator. */
export type ScopeFilters<TFields extends readonly SchemaFieldDefinition[]> = {
  readonly [TField in keyof FilterHandles<TFields>]: {
    readonly [TOperator in keyof FilterHandles<TFields>[TField]]: FilterHandles<TFields>[TField][TOperator] extends FilterHandle<
      infer TApplied
    >
      ? ScopeFilter<TApplied>
      : never;
  };
};

/**
 * The enclosing root's scope. Every member is a getter: read it where it is
 * used. To name parts of it, destructure through `$derived`.
 */
export type DataViewsScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<
  DataViewsProvider<TFields, TRow>,
  "collection" | "capabilities" | "views" | "refresh" | "runAction"
> & {
  /** Every state and command, in groups. */
  readonly store: CleanStore<TRow>;
  /** The query in force, its view and what was refused of it. */
  readonly query: QueryState;
  /** The rows of the page shown. */
  readonly rows: RowModel<TRow>;
  /** What a renderer says in place of the rows or over them, or null. */
  readonly status: DisplayStatus | null;
  /** Whether a request is in flight. */
  readonly pending: boolean;
  readonly selection: SelectionState;
  readonly filters: ScopeFilters<TFields>;
};

/** @throws Outside a root, or over another collection than the root's. */
export type GetDataViews = <
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  collection: Collection<TFields, TRow>,
) => DataViewsScope<TFields, TRow>;

/** A read-only reactive reference, as Svelte's own `MediaQuery` is. */
export type DataViewsValue<TValue> = { readonly current: TValue };

export type UseDataViewsValue = <TValue, TSelected = TValue>(
  getChannel: () => ReadonlyChannel<TValue>,
  options?: {
    readonly select?: (value: TValue) => TSelected;
    /** Whether two selections say the same; `Object.is` by default. */
    readonly isEqual?: (previous: TSelected, next: TSelected) => boolean;
  },
) => DataViewsValue<TSelected>;

/** What a reset would do. The control over it is the application's. */
export type UseReset = <TRow extends object>(
  getStore: () => CleanStore<TRow>,
  getConfig?: () => ResetConfig,
) => {
  /** Whether a reset would change anything. */
  readonly resettable: boolean;
  /** Where the reset lands as a link; null without `spellHref`. */
  readonly href: string | null;
  readonly reset: () => boolean;
};

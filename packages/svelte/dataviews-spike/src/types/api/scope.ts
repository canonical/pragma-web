/** The scope of a root: what an application reads and edits. */
import type {
  Collection,
  DataViewsProvider,
  DisplayStatus,
  FilterHandle,
  PredicateOperand,
  QueryState,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
  SourceRefusal,
} from "@canonical/dataviews-core";
import type {
  EmptyOr,
  FilterFeedback,
  FilterHandles,
  RowModel,
  SelectionState,
} from "@canonical/dataviews-core/bindings";
import type { CleanStore } from "./coreAdditions.js";

/** What every filter carries. */
type FilterMembers<TApplied> = {
  /** The applied value, or empty while no predicate stands. */
  readonly applied: EmptyOr<TApplied>;
  readonly feedback: FilterFeedback;
  /** Set the operands of a control that binds neither member below. */
  readonly set: (
    operands: readonly PredicateOperand[],
  ) => readonly SourceRefusal[];
  readonly clear: () => readonly SourceRefusal[];
};

/** A filter that is typed: text, a number or a date. */
type TypedFilter<TApplied> = FilterMembers<TApplied> & {
  /** The text in the input as last edited: bind it with `bind:value`. */
  get input(): string;
  /** Runs `edit`. Svelte writes a number for a number input, and nothing for an empty one; both become text. */
  set input(value: string | number | null | undefined);
};

/** A filter over a field's options. */
type ChoicesFilter<TOption> = FilterMembers<ReadonlySet<TOption>> & {
  /** The applied options, for `<select multiple bind:value>` or `bind:group`. None clears the filter. */
  get choices(): TOption[];
  set choices(options: readonly TOption[]);
};

/** One filter, by what its field applies. A presence is set, never typed. */
export type ScopeFilter<TApplied> = [TApplied] extends [
  ReadonlySet<infer TOption>,
]
  ? ChoicesFilter<TOption>
  : [TApplied] extends [boolean]
    ? FilterMembers<TApplied>
    : TypedFilter<TApplied>;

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
    readonly select?: ((value: TValue) => TSelected) | undefined;
    /** Whether two selections say the same; `Object.is` by default. */
    readonly isEqual?:
      | ((previous: TSelected, next: TSelected) => boolean)
      | undefined;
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

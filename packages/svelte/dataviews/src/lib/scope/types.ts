/** The scope of a root: what an application reads and edits. */

import type {
  DataViewsMessages,
  DataViewsProvider,
  DisplayStatus,
  FilterHandle,
  PredicateOperand,
  QueryState,
  ReadonlyChannel,
  RowRecord,
  SchemaFieldDefinition,
  SourceRefusal,
} from "@canonical/dataviews-core";
import type {
  Announcer,
  EmptyOr,
  FilterFeedback,
  FilterHandles,
  FilterInputs,
  RowModel,
  SelectionState,
} from "@canonical/dataviews-core/bindings";
import type { MachineScope } from "../reactivity/index.js";

/** What a channel of the core holds. */
type Held<TChannel> =
  TChannel extends ReadonlyChannel<infer TValue> ? TValue : never;

/** What every filter carries. */
type FilterMembers<TApplied> = {
  /** The applied value, or empty while no predicate stands. */
  readonly applied: EmptyOr<TApplied>;
  /** What became of the last edit. */
  readonly feedback: FilterFeedback;
  /** Set the operands of a control that binds neither member below. */
  readonly set: (
    operands: readonly PredicateOperand[],
  ) => readonly SourceRefusal[];
  readonly clear: () => readonly SourceRefusal[];
  /**
   * The other conditions that stand on the field under this operator, those
   * this filter does not edit, each with its `nth` there. Empty while one
   * condition stands, or none.
   */
  readonly others: Held<FilterHandle<TApplied>["others"]>;
  /** Which of the conditions this filter edits; 0 while none stands. */
  readonly nth: Held<FilterHandle<TApplied>["nth"]>;
};

/** A filter that is typed: text, a number or a date. */
type TypedFilter<TApplied> = FilterMembers<TApplied> & {
  /** The text in the input as last edited: bind it with `bind:value`. */
  get input(): string;
  /**
   * Edits the filter. Svelte writes a number for a number input, and nothing
   * for an empty one; both become text.
   */
  set input(value: string | number | null | undefined);
};

/** A filter over a field's options. */
type ChoicesFilter<TOption> = FilterMembers<ReadonlySet<TOption>> & {
  /**
   * The applied options, for `<select multiple bind:value>` or `bind:group`.
   * None clears the filter.
   */
  get choices(): TOption[];
  set choices(options: readonly TOption[]);
};

/** One filter, by what its field applies. A presence is set, never typed. */
type ScopeFilter<TApplied> = [TApplied] extends [ReadonlySet<infer TOption>]
  ? ChoicesFilter<TOption>
  : [TApplied] extends [boolean]
    ? FilterMembers<TApplied>
    : TypedFilter<TApplied>;

/** One filter per field and legal operator. */
type ScopeFilters<TFields extends readonly SchemaFieldDefinition[]> = {
  readonly [TField in keyof FilterHandles<TFields>]: {
    readonly [TOperator in keyof FilterHandles<TFields>[TField]]: FilterHandles<TFields>[TField][TOperator] extends FilterHandle<
      infer TApplied
    >
      ? ScopeFilter<TApplied>
      : never;
  };
};

/** What `getDataViews` returns: every member a getter. */
export type DataViewsScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<
  DataViewsProvider<TFields, TRow>,
  "collection" | "capabilities" | "store" | "views" | "refresh" | "runAction"
> & {
  /** The query in force, its view and what was refused of it. */
  readonly query: QueryState;
  /** The rows of the page shown. */
  readonly rows: RowModel<TRow>;
  /** What a renderer says in place of the rows or over them, or null. */
  readonly status: DisplayStatus | null;
  /** Whether a request is in flight. */
  readonly pending: boolean;
  readonly selection: SelectionState;
  /** This root's own filters: two roots over a provider never share a half-typed one. */
  readonly filters: ScopeFilters<TFields>;
};

/** What `useDataViewsValue` returns: a live reference, read at `current`. */
export type DataViewsValue<TValue> = { readonly current: TValue };

/** What `useReset` returns. */
export type DataViewsReset = {
  /** Whether a reset would change anything. */
  readonly resettable: boolean;
  /** Where the reset lands as a link; null where addresses cannot be spelled. */
  readonly href: string | null;
  readonly reset: () => boolean;
};

/**
 * What a part works with, each member read as it changes: the provider, the
 * words, who speaks for the part, and whether scripts run.
 */
export type PartScope = MachineScope & {
  /**
   * The announcer whose live region the part draws itself: a root's own, and
   * that of a part given a provider. Null where the enclosing root speaks.
   */
  readonly region: Announcer | null;
};

/** What a root puts in reach of its parts. */
export type DataViewsRoot = MachineScope & {
  /** This root's filter records, shared by its form and the application. */
  readonly inputs: FilterInputs<readonly SchemaFieldDefinition[]>;
};

/** The provider and words a root or a part was given, as it reads them. */
export type GivenScope = {
  readonly provider?: unknown;
  readonly messages?: Partial<DataViewsMessages> | undefined;
  readonly labels?: object | undefined;
};

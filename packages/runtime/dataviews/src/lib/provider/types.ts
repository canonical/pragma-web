/**
 * The provider's contract: the configuration it is built from, the handle
 * it hands an application, and the internal host its ports and the
 * framework bindings drive.
 */

import type {
  ActionRequest,
  ActionRun,
  ActionRunner,
} from "../action/index.js";
import type { Collection } from "../collection/index.js";
import type { DataViewsState, QueryCoordinator } from "../coordinator/index.js";
import type { HistoryMode, NavigationAdapter } from "../navigation/index.js";
import type { Batch, Channel, ReadonlyChannel } from "../observable/index.js";
import type {
  Persistor,
  PreferenceScope,
  Presentation,
  ViewArrangement,
  ViewPresentation,
} from "../presentation/index.js";
import type {
  Predicate,
  PredicateOperator,
  PredicateRef,
  Query,
  QueryCommand,
} from "../query/index.js";
import type { Completion, QueryIssue, SourceRefusal } from "../result/index.js";
import type {
  Applicability,
  RowIdentifier,
  RowModel,
  RowRecord,
} from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { Selection } from "../selection/index.js";
import type {
  FacetFieldNameOf,
  Source,
  SourceCapabilities,
} from "../source/index.js";
import type {
  DataViewsStore,
  InitialState,
  PreferencePath,
  QueryGroup,
  ResetConfig,
  ResetPath,
} from "../store/index.js";
import type {
  SavedViews,
  SavedViewsPort,
  ViewAdoptionCause,
} from "../views/index.js";

/**
 * The provider: the one owner of a collection's state and of the ports
 * that feed it. Built once per page over a module-scope collection, a
 * source and, optionally, a navigation adapter, a view store and a
 * persistor; every mount that reads it calls `observe()`. Its state lives
 * in `store`, and nowhere else.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsProvider<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = {
  /** The collection this provider was built over; the witness a binding compares. */
  readonly collection: Collection<TFields, TRow>;
  /**
   * A frozen copy of what the source declares it can execute, taken once
   * when the provider is built. Connected parts, and DataTable's
   * sortable columns, offer only what is declared; a command outside it is
   * refused at the boundary and moves nothing.
   */
  readonly capabilities: SourceCapabilities;
  /**
   * The collection's state, in four groups: the query, the viewer's
   * preferences, the selection and the source's answer. Every move
   * commits once.
   */
  readonly store: DataViewsStore<TRow>;
  /** The saved views, or null without a `views` port. */
  readonly views: SavedViews | null;
  /**
   * Request the current query again, keeping the rows shown; unobserved, it
   * reads the source within the call, and a source that must load to answer
   * does so once the provider is observed. The first page needs no refresh: a
   * provider shows what its source holds once built, and asks for the rest
   * once observed. A withheld query is not asked for.
   */
  readonly refresh: () => void;
  /**
   * Run one declared action over the given identities, or over the
   * selection when none are given. Resolves with the settled run once every
   * captured target has an outcome — a target the source reports nothing
   * for fails rather than staying pending. Successful targets leave the
   * selection; failures stay for review. Rejects when the action is not
   * declared, addresses nothing, or addresses more than the declaration
   * allows. Null when the provider was given no `actions`.
   */
  readonly runAction: ((request: ActionRequest) => Promise<ActionRun>) | null;
  /**
   * Start the ports and return the release. Ref-counted: every mount calls it
   * in an effect. Construction starts nothing: it only reads, once, what the
   * source already holds.
   */
  readonly observe: () => () => void;
};

/**
 * A provider over any collection, as a binding holds one where it cannot
 * know the records: in a root's context, or in an element's property. Every
 * `DataViewsProvider` is one, with no cast. Only the collection's `identify`
 * is left out: it takes the record its collection was declared over, and so
 * keeps a provider of one record type from standing for a provider of any.
 * The machines and the readers of `./bindings` take this type, and
 * `narrowProvider` gives the typed provider back to whoever holds its
 * collection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type AnyDataViewsProvider = Omit<
  DataViewsProvider<readonly SchemaFieldDefinition[], object>,
  "collection"
> & {
  /** The collection the provider was built over, less its `identify`. */
  readonly collection: Omit<
    Collection<readonly SchemaFieldDefinition[], object>,
    "identify"
  >;
};

/**
 * Configuration of one DataViews provider: the collection it is built
 * over, the source that answers it, and the ports it drives.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsProviderConfig<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = {
  /** The module-scope collection: schema, identity and record types. */
  readonly collection: Collection<TFields, TRow>;
  /** The source that executes the requests; its capabilities are read here. */
  readonly source: Source<TRow>;
  /**
   * Where the query is projected, read once at construction; left out, a
   * `createMemoryNavigation()` of its own, which spells no href.
   */
  readonly navigation?: NavigationAdapter | undefined;
  /**
   * How each query transition enters the adapter's history; by default a search
   * replaces and every other transition pushes.
   */
  readonly history?: HistoryPolicy | undefined;
  /**
   * The saved views, `createSavedViews(viewStore)`; left out, the provider
   * keeps no views and ships none of them.
   */
  readonly views?: SavedViewsPort | undefined;
  /**
   * `createActionRunner`, which the provider binds to its own source; left
   * out, `runAction` is null and the provider ships none of it.
   */
  readonly actions?: ((source: Source<TRow>) => ActionRunner) | undefined;
  /**
   * Where the viewer's preferences are kept; in memory for the session when
   * left out.
   */
  readonly persistor?: Persistor | undefined;
  /**
   * Where the store starts and a reset lands; an adapter carrying a query
   * wins. Its preferences are drawn from the first frame, until the persistor
   * is read.
   */
  readonly initialState?: InitialState | undefined;
  /**
   * The fields whose facets every request asks the source for — the options
   * and counts Filters shows beside a choice, the range beside a number or a
   * date — each one the source declares: a field it does not is refused, and
   * the provider throws when it is built, before anything executes. A
   * filterable `choices` field whose options are the server's must be named,
   * since its facet is where its options come from, and the provider throws
   * otherwise. None when left out.
   */
  readonly facets?: readonly FacetFieldNameOf<TFields>[] | undefined;
};

/**
 * What a query transition changed, named for the member it moved: the key
 * a history policy is written against. `Transition` is the announced move
 * itself, on the internal host.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryTransition =
  "filter" | "search" | "sort" | "group" | "window" | "view";

/**
 * How query transitions enter the adapter's history: one mode for every
 * transition, or overrides per transition over the default.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type HistoryPolicy =
  HistoryMode | Readonly<Partial<Record<QueryTransition, HistoryMode>>>;

/**
 * What moved the query: a transition that enters history, a collapse —
 * which has no spelling and enters none — the location adopted, a reset
 * back to where the provider started, or a saved view reverted to or left,
 * which respell the entry in place.
 */
export type TransitionCause =
  QueryTransition | "collapse" | "reset" | AdoptionCause;

/**
 * Whose authority an adoption takes: the location's, or a saved view's —
 * opened, reverted to, or left — spelled once, by the saved views.
 */
export type AdoptionCause = "adopt" | ViewAdoptionCause;

/**
 * One move of the query, as the location sync hears it: where the query
 * now stands, what moved it, and how the move enters history — null when it
 * enters none, because the location moved it or it has no spelling. The
 * saved view open beside it is the host's `view`, moved before the
 * transition is announced.
 */
export type Transition = {
  readonly query: Query;
  readonly cause: TransitionCause;
  readonly history: HistoryMode | null;
};

/** The history mode of every cause, resolved from the provider's policy. */
export type TransitionHistory = Readonly<
  Record<QueryTransition, HistoryMode> &
    Record<Exclude<TransitionCause, QueryTransition>, HistoryMode | null>
>;

/**
 * The provider's internal host: what its ports and the core's machines
 * drive, and nothing an application or a binding reaches. Tests drive it as
 * a port does, through `readProviderHost` on the testing entry point.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ProviderHost<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<DataViewsProvider<TFields, TRow>, "collection" | "capabilities"> & {
  /**
   * The coordinator's state — query, window, result and pending request —
   * published at every mutation boundary: what the ports read. The store
   * projects its groups from it.
   */
  readonly state: ReadonlyChannel<DataViewsState<TRow>>;
  /** Every refusal a query would incur; empty means executable. */
  readonly listRefusals: (query: Query) => readonly SourceRefusal[];
  /**
   * Replace the conjunct at `nth` of the predicate's address, 0 when left
   * out, or add it where the address holds none, as one transition; the
   * window returns to page one. Given `history`, the transition enters
   * history that way rather than as the policy says: a typed value's later
   * edits in one input session replace the entry its first one entered.
   */
  readonly setPredicate: (
    predicate: Predicate,
    nth?: number,
    history?: HistoryMode,
  ) => readonly SourceRefusal[];
  /**
   * Add a conjunct beside any already at its address, as one transition;
   * the window returns to page one. A conjunct the query already holds is
   * no change, since A AND A is A. Given `history`, the transition enters
   * history that way rather than as the policy says.
   */
  readonly addPredicate: (
    predicate: Predicate,
    history?: HistoryMode,
  ) => readonly SourceRefusal[];
  /**
   * Remove the conjunct at `nth` of an address, 0 when left out; the window
   * returns to page one. A conjunct already gone is no change.
   */
  readonly removePredicate: (
    field: string,
    operator: PredicateOperator,
    nth?: number,
  ) => readonly SourceRefusal[];
  /**
   * Remove the named conjuncts and add others, as one transition: a set
   * moved to another operator, two bounds merged into one. Each ref names a
   * conjunct as the query stands before the edit; one naming none, or named
   * twice, is a stale reading of the query and throws. The window returns to
   * page one.
   */
  readonly editPredicates: (
    remove: readonly PredicateRef[],
    add: readonly Predicate[],
  ) => readonly SourceRefusal[];
  /**
   * Request the current query again and name the request. A withheld query
   * is never asked for, so refreshing one throws.
   */
  readonly refresh: () => string;
  /**
   * Adopt an externally authoritative query with the saved view open beside
   * it — null for none — and name the request it issued, or null when the
   * query did not move or is withheld. Query and view move as one
   * transition, so one write enters history once. The cause says whose
   * authority: the location's (`adopt`), which is never written back; a view
   * opened (`view`), which enters history as the policy says; or a view
   * reverted to or left (`revert`), which replaces. Given the narrowing
   * clauses its link was refused for, the query is withheld rather than run;
   * given none, nothing is withheld; left out, what is withheld stands while
   * the slice stays where it is.
   */
  readonly adopt: (
    query: Query,
    cause: AdoptionCause,
    view: string | null,
    withheld?: readonly QueryIssue[],
  ) => string | null;
  /**
   * The saved view open beside the query — the location's `view`, or the
   * initial state's — or null: read with the query the provider stands on when
   * it is built, moved by
   * `adopt`, and spelled beside every query the location sync writes. It
   * asks the source for nothing and never marks a view modified.
   */
  readonly view: ReadonlyChannel<string | null>;
  /**
   * Every move of the query, as it happens: what the location sync writes
   * from. Null until the first move.
   */
  readonly transitions: ReadonlyChannel<Transition | null>;
  /**
   * Remove one refused parameter of the location — a filter or the search
   * a followed link carried — as the link to the URL without it does: the
   * location moves, entering history as a filter or the search does, and
   * the query it then carries is read. One the initial state carried leaves
   * the refusals, and moves nothing.
   */
  readonly clearRefused: (parameter: string) => void;
  /**
   * Where a link that removes one refused parameter leads before scripts
   * run, or null where the adapter spells no URLs: to the query
   * `clearRefused` leaves.
   */
  readonly spellRefusedHref: (parameter: string) => string | null;
  /**
   * The adapter's read side, with its `spellHref` when it has one; never
   * `navigate`, since the location sync is the one writer.
   */
  readonly navigation: Pick<
    NavigationAdapter,
    "read" | "subscribe" | "spellHref"
  >;
  /** Complete the pending request; false when it is not the one pending. */
  readonly complete: (
    requestId: string,
    completion: Completion<TRow>,
  ) => boolean;
  /**
   * Whether a schema field applies to a row, by the field's type scoping.
   * Always "applies" on a monomorphic collection, and on a field the schema
   * does not scope.
   *
   * The body cell reads this: a not-applicable cell is the third state
   * beside value and empty.
   */
  readonly readApplicability: (field: string, row: TRow) => Applicability;
  /**
   * The type remembered for a selected identity, or null when the provider
   * never modelled it while it was selected — a selection restored by a host
   * over rows this provider has not seen. A remembered type is let go when
   * the rows are next replaced after its identity leaves the selection, so
   * one reselected before then answers as before. It answers from the row on
   * display whenever there is one, so it never contradicts `readApplicability`,
   * and it changes only with a `rows` or a `selection` publication: watching
   * those is watching this.
   *
   * A binding's action reads this to decide whether an action applies to
   * records selected on an earlier page.
   */
  readonly readRecordType: (id: string) => string | null;
};

/**
 * The host of a provider over any collection, as a machine reads it: less
 * what only the provider's own types can say of a record. Applicability
 * stays, since it reads a row's type name and nothing else of it.
 */
export type AnyProviderHost = Omit<
  ProviderHost<readonly SchemaFieldDefinition[], object>,
  "collection" | "complete"
> &
  Pick<AnyDataViewsProvider, "collection">;

/** Configuration of one collection's record typing. */
export type RecordTypingConfig<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = {
  /** The collection, whose declared types and scoped fields are read. */
  readonly collection: Collection<TFields, TRow>;
  /** The selection whose identities are the ones worth remembering. */
  readonly selection: Selection;
  /** The displayed rows, read for a type the memory has not taken yet. */
  readonly rows: ReadonlyChannel<RowModel<TRow>>;
};

/** One collection's record typing: what the provider answers about types. */
export type RecordTyping<TRow extends object = RowRecord> = {
  /** Why a model cannot be displayed, or null when every row is typed. */
  readonly readRejection: (model: RowModel<TRow>) => string | null;
  /** Whether a schema field applies to a row. */
  readonly readApplicability: (field: string, row: TRow) => Applicability;
  /** The remembered type of a selected identity. */
  readonly readRecordType: (id: string) => string | null;
  /** Take the type of every selected row of a model about to be replaced. */
  readonly remember: (model: RowModel<TRow>) => void;
  /** Drop the memory: the generation moved, so nothing displayed survives. */
  readonly forget: () => void;
};

/** Configuration of the source run: the host it feeds and the source it drives. */
export type SourceRunConfig<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = {
  readonly host: ProviderHost<TFields, TRow>;
  readonly source: Source<TRow>;
  /** The fields whose facets every request asks for, each one declared. */
  readonly facets: readonly string[];
};

/** Configuration of the location sync: the host and the adapter. */
export type LocationSyncConfig<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = {
  readonly host: ProviderHost<TFields, TRow>;
  readonly navigation: NavigationAdapter;
  /**
   * Whether the provider keeps saved views. Without, a view the location
   * names is read as none, and spelled out of it.
   */
  readonly keepsViews: boolean;
  /**
   * What the query the provider stands on was refused for when it read it
   * at construction, reported while neither the provider's query nor the
   * location has moved since.
   */
  readonly issues: readonly QueryIssue[];
  /**
   * Whether the initial state carries a query, which a router's loader may
   * read an address without one as.
   */
  readonly hasInitialQuery: boolean;
  /**
   * Move a table's order and hidden columns a read carries into the
   * preferences of the view it names: every read after the construction's.
   */
  readonly arrange: (arrangement: ViewArrangement) => void;
};

/**
 * Where a provider starts, read before anything observes it: the initial
 * state's query a reset returns to, the location's query when it carries
 * one, what the query it stands on refused, the open view and the
 * arrangement a followed link carries.
 */
export type StartingPoint = {
  /**
   * Where the provider started: the initial state's query, which a reset
   * returns to; none without one, when it starts on the empty query.
   */
  readonly start: Query | undefined;
  /** Whether the initial state carries a query, read as a location's is. */
  readonly hasInitialQuery: boolean;
  /** The location's query, when it carries one. */
  readonly initial: Query | undefined;
  /**
   * What the query the provider stands on was refused for: the location's
   * when it carries one, the initial state's otherwise, none without either.
   */
  readonly issues: readonly QueryIssue[];
  /**
   * The location's refused clauses that would have narrowed its query, which
   * withhold it; none when the provider does not stand on the location.
   */
  readonly withheld: readonly QueryIssue[];
  /** The saved view open beside the query the provider stands on. */
  readonly view: string | null;
  /** The saved view the initial state names, which a reset opens. */
  readonly startView: string | null;
  /** The arrangement a followed link carries, with the view it named, if any. */
  readonly linked: ViewArrangement | undefined;
  /** The viewer's preferences the initial state carries; empty for none. */
  readonly preferences: ViewPresentation;
};

/** One preference path a reset clears, with its scope: none for all. */
export type PlannedPreference = {
  readonly path: PreferencePath;
  readonly scope: PreferenceScope | undefined;
};

/** What a reset's config removes, read once per call. */
export type ResetPlan = {
  /** No `at`: the selection empties and the generation ends too. */
  readonly bare: boolean;
  /** Whether the query lands. */
  readonly query: boolean;
  /** The preference paths it clears, none covering another. */
  readonly preferences: readonly PlannedPreference[];
  /** What the one persistor clear removes: undefined for every key. */
  readonly scopes: readonly PreferenceScope[] | undefined;
};

/** One port's run: starts on `observe()`, stops through its release. */
export type PortRun = {
  readonly observe: () => () => void;
};

/** The source's run: a port, and what it can answer unobserved. */
export type SourceRun = PortRun & {
  /**
   * Ask for the query in force again, as the reader does. Observed, the live
   * run executes it. Unobserved, it completes from what the source reads
   * within the call — refused when the source cannot run it, published when
   * the source answers, and left pending for the first observer when it
   * cannot answer without waiting; nothing is executed or subscribed.
   */
  readonly refresh: () => void;
  /**
   * Publish the first page from what the source already holds for the query
   * the provider was built on, or why there is none; a source that holds
   * nothing leaves the provider idle, with no request issued, until it is
   * observed.
   */
  readonly publishHeld: () => void;
};

/** One ref-counted observation over several ports. */
export type PortsObservation = PortRun & {
  /** How many observers hold the ports right now. */
  readonly observers: number;
};

/** Configuration of one ports observation. */
export type PortsObservationConfig = {
  /** The ports, in the order they start; they stop in reverse. */
  readonly ports: readonly PortRun[];
  /** Runs once the first observer has started every port. */
  readonly runAfterStart: () => void;
};

/** Configuration of the provider's query path. */
export type QueryCommandsConfig<TRow extends object = RowRecord> = {
  readonly coordinator: QueryCoordinator<TRow>;
  readonly capabilities: SourceCapabilities;
  readonly source: Source<TRow>;
  /** Publish the coordinator's state after a move. */
  readonly publish: () => void;
  /** Where every move is announced, after its state is published. */
  readonly transitions: Channel<Transition | null>;
  /** How each cause enters history. */
  readonly history: TransitionHistory;
  /** The saved view open beside the query, which an adoption moves with it. */
  readonly view: Channel<string | null>;
};

/**
 * The provider's query path: the refusal check, the command boundary, and
 * the two moves the ports make.
 */
export type QueryCommands = Pick<
  ProviderHost,
  "listRefusals" | "adopt" | "refresh"
> & {
  /**
   * Apply one command at the boundary; the refusals it incurs, empty when
   * applied. Given `history`, its transition enters history that way rather
   * than as the policy says.
   */
  readonly applyCommand: (
    command: QueryCommand,
    history?: HistoryMode,
  ) => readonly SourceRefusal[];
};

/**
 * The location sync: the loop and the issues it publishes. On start the
 * location wins when it carries a query, and takes the host's query when it
 * carries none. After that, a transition with a history mode is written in
 * that mode where the location says otherwise — over the query the location
 * already decodes to, only the view's parameter is placed — and every
 * external location change — back, forward, a pasted URL — has its refusals
 * reported, is adopted and made canonical in place, and is never written
 * back.
 */
export type LocationSync = PortRun & {
  /** The owned parameters the location carries that were refused. */
  readonly issues: ReadonlyChannel<readonly QueryIssue[]>;
  /**
   * Remove one refused parameter from the location, entering history as
   * `history` says, and read the location that leaves: the move a link to
   * the URL without that parameter makes. One the location does not carry
   * leaves the refusals alone.
   */
  readonly clearRefused: (parameter: string, history: HistoryMode) => void;
  /**
   * What the location carries without one refused parameter, a table's
   * arrangement kept: where a link that removes it leads before scripts run.
   */
  readonly spellWithoutRefused: (parameter: string) => URLSearchParams;
  /** Forget every refused parameter, those the provider was built with too. */
  readonly forgetRefused: () => void;
};

/**
 * What a provider's store is projected from, and the commands it runs as
 * one commit each.
 */
export type ProviderStoreConfig<TRow extends object = RowRecord> = {
  /** The commit every group's channel belongs to. */
  readonly batch: Batch;
  /** The coordinator's state: the query, the window and the answer. */
  readonly state: ReadonlyChannel<DataViewsState<TRow>>;
  /** The saved view open beside the query. */
  readonly view: ReadonlyChannel<string | null>;
  /** The parameters the adapter carried that were refused. */
  readonly refused: ReadonlyChannel<readonly QueryIssue[]>;
  /** The shared row model. */
  readonly rows: ReadonlyChannel<RowModel<TRow>>;
  readonly selection: Selection;
  readonly presentation: Presentation;
  /** The query group's commands and reads. */
  readonly commands: Omit<QueryGroup, "state">;
  /** The store's reset, run as one commit. */
  readonly reset: DataViewsStore["reset"];
  /** The paths a reset would change. */
  readonly listChanges: (config?: ResetConfig) => readonly ResetPath[];
  readonly listResetRefusals: DataViewsStore["listResetRefusals"];
  readonly spellResetHref: DataViewsStore["spellResetHref"];
  readonly readSnapshot: () => InitialState;
};

/** Configuration of the provider's completion path. */
export type RequestCompleterConfig<TRow extends object = RowRecord> = {
  readonly coordinator: QueryCoordinator<TRow>;
  /** The shared row model, written here and nowhere else. */
  readonly rows: Channel<RowModel<TRow>>;
  readonly identify: RowIdentifier<TRow>;
  /** The record typing, or null on a monomorphic collection. */
  readonly recordTyping: RecordTyping<TRow> | null;
  /** Publish the coordinator's state after a completion. */
  readonly publish: () => void;
};

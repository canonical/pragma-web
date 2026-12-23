/**
 * The store's contract: one immutable value in four groups, each read
 * through one channel and moved by its own commands. Three groups are
 * written, `query`, `preferences` and `selection`, and one is read, `result`.
 * Every move commits once: every channel that changed is readable before
 * any listener of any group hears of it.
 */

import type { ResultState } from "../coordinator/index.js";
import type { ReadonlyChannel } from "../observable/index.js";
import type {
  PreferencePatch,
  PreferenceScope,
  PreferencesState,
  ViewPresentation,
} from "../presentation/index.js";
import type {
  GroupPath,
  GroupTerm,
  Predicate,
  PredicateEdit,
  PredicateRef,
  Query,
  QueryClearPath,
  SortTerm,
  WindowNavigation,
} from "../query/index.js";
import type { QueryIssue, SourceRefusal } from "../result/index.js";
import type { RowModel, RowRecord } from "../rows/index.js";
import type { SelectionState } from "../selection/index.js";

/**
 * Where a store starts and where a reset lands: the query spelled as
 * canonical parameter text, `view=` included when a view is open, and the
 * viewer's column preferences where they are known before the persistor is
 * read. Plain JSON, so a server hands the client the one it rendered with
 * and both draw the same table.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type InitialState = {
  /** `status=running&sort=cores__desc&page=2&size=50`; left out, the empty query. */
  readonly query?: string | undefined;
  /**
   * The arrangement to draw until the persistor's first read lands, such as
   * one a server read from a cookie. That read replaces it; without a
   * persistor it is where the session's preferences start. It belongs to the
   * view the store starts on, or to the default arrangement with none open. A
   * reset never returns to it.
   */
  readonly preferences?: ViewPresentation | undefined;
};

/**
 * The query group's value: the query and its window, the saved view open
 * beside it, and the parameters the adapter carried that were refused.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryState = Query & {
  /** The saved view open beside the query, or null. */
  readonly view: string | null;
  /**
   * The parameters the navigation adapter carried that were refused, a
   * server render's too; empty while the query is clean.
   */
  readonly refused: readonly QueryIssue[];
};

/**
 * What `spellHref` spells: a query, and the view open beside it, the
 * current one when left out.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryDestination = Query & {
  readonly view?: string | null | undefined;
};

/**
 * The query group: the query state, and the commands that move it. Every
 * write answers with the refusals of the query it would produce, empty when
 * applied; a refused write commits nothing, asks the source for nothing and
 * navigates nowhere.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryGroup = {
  /** The query state, at one identity until the query, view or refusals move. */
  readonly state: ReadonlyChannel<QueryState>;
  readonly setSearch: (search: string) => readonly SourceRefusal[];
  /** Replace the ordering; each term names one of the collection's fields. */
  readonly setSort: (sort: readonly SortTerm[]) => readonly SourceRefusal[];
  /**
   * Work in progress: replace the grouping levels. Refused while no source
   * declares a groupable field.
   */
  readonly setGroup: (group: readonly GroupTerm[]) => readonly SourceRefusal[];
  /**
   * Work in progress: replace the collapsed group paths. Refused while no
   * source honours collapse.
   */
  readonly setCollapsed: (
    collapsed: readonly GroupPath[],
  ) => readonly SourceRefusal[];
  readonly navigateWindow: (
    window: WindowNavigation,
  ) => readonly SourceRefusal[];
  /**
   * Replace the conjunct at `nth` of the predicate's address, 0 when left
   * out, or add it where the address holds none; the window returns to page
   * one.
   */
  readonly setPredicate: (
    predicate: Predicate,
    nth?: number,
  ) => readonly SourceRefusal[];
  /**
   * Add a conjunct beside any already at its address; the window returns to
   * page one. A conjunct the query already holds is no change.
   */
  readonly addPredicate: (predicate: Predicate) => readonly SourceRefusal[];
  /** Remove one conjunct; one already gone is no change. */
  readonly removePredicate: (ref: PredicateRef) => readonly SourceRefusal[];
  /**
   * Remove the named conjuncts and add others in one commit. A ref naming
   * none, or named twice, is a stale reading of the query and throws.
   */
  readonly editPredicates: (edit: PredicateEdit) => readonly SourceRefusal[];
  /**
   * Empty the named parts of the query, and their refused clauses, in one
   * commit from page one. Sort, grouping, the open view and the page size
   * stay. A clear that changes nothing commits nothing.
   */
  readonly clear: (
    paths: readonly [QueryClearPath, ...QueryClearPath[]],
  ) => readonly SourceRefusal[];
  /** Every refusal a query would incur; empty means it can run. */
  readonly listRefusals: (query: Query) => readonly SourceRefusal[];
  /**
   * A destination as the navigation adapter's href, carrying the refused
   * clauses the query is withheld for; null without `spellHref`.
   */
  readonly spellHref: (destination: QueryDestination) => string | null;
};

/**
 * The preferences group: the arrangement in force, and the commands that
 * change it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferencesGroup = {
  readonly state: ReadonlyChannel<PreferencesState>;
  /**
   * Change keys where a change is written now, in one commit, saved behind.
   * A key set to undefined is removed, so the layer beneath shows through.
   * True when anything changed.
   */
  readonly arrange: (patch: PreferencePatch) => boolean;
  /** Read the persistor again, and write again the changes whose write failed. */
  readonly refresh: () => void;
};

/**
 * The selection group: the selected records, and the commands that edit
 * them. It lasts for this visit and no longer. Each command is one commit,
 * and answers true when it changed the selection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SelectionGroup = {
  readonly state: ReadonlyChannel<SelectionState>;
  readonly toggle: (id: string) => boolean;
  readonly set: (ids: readonly string[]) => boolean;
  readonly add: (ids: readonly string[]) => boolean;
  readonly remove: (ids: readonly string[]) => boolean;
  readonly clear: () => boolean;
};

/**
 * The result group's value: what the source returned for the query.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResultGroupState<TRow extends object = RowRecord> = {
  /**
   * Which generation this answer belongs to: a completion of an earlier one
   * never publishes into it.
   */
  readonly generation: number;
  /** How the answer stands: its status, and the page or the problem. */
  readonly outcome: ResultState<TRow>;
  /**
   * The displayed rows as one shared model: stable identities in result
   * order, at one identity between commits that leave them alone.
   */
  readonly rows: RowModel<TRow>;
  /** True when the displayed rows were produced by the current query and window. */
  readonly resultMatchesQuery: boolean;
  /** The one request awaiting completion, or null when none is outstanding. */
  readonly pendingRequestId: string | null;
};

/**
 * The result group: read-only, since nothing an application calls writes it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResultGroup<TRow extends object = RowRecord> = {
  readonly state: ReadonlyChannel<ResultGroupState<TRow>>;
};

/**
 * Where a reset lands in the preferences: all of them, the `table`
 * namespace, one table's keys (its id spelled as they spell it), or one
 * exact key, which never reaches a longer key it prefixes.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferencePath = "preferences" | `preferences.${PreferenceScope}`;

/**
 * One path a reset removes your changes under: the whole query, the open
 * view included, or a preference path.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResetPath = "query" | PreferencePath;

/**
 * Why a reset refuses its `to`: a decode issue of its query, or a refusal by
 * the source's own check.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResetRefusal = QueryIssue | SourceRefusal;

/**
 * What a reset removes. With no `at`, everything: the query, your
 * preferences at the target left in force, the selection, and the result's
 * generation. `to` is allowed only where the query is reset.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResetConfig =
  | {
      /** "query" first, so the compiler can allow `to`. */
      readonly at?: "query" | readonly ["query", ...PreferencePath[]];
      /**
       * The query to land on, for this call only; `initialState` never moves.
       * Its preferences are not read: a reset clears the viewer's.
       */
      readonly to?: InitialState;
    }
  | {
      readonly at: PreferencePath | readonly PreferencePath[];
      readonly to?: never;
    };

/**
 * A provider's store: the one place its state lives, in four groups.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsStore<TRow extends object = RowRecord> = {
  readonly query: QueryGroup;
  readonly preferences: PreferencesGroup;
  readonly selection: SelectionGroup;
  readonly result: ResultGroup<TRow>;
  /**
   * Remove your changes under `at` in one commit that replaces the adapter's
   * entry; false when nothing changed or the source refuses `to`.
   */
  readonly reset: (config?: ResetConfig) => boolean;
  /** The paths `reset(config)` would change now; empty when none. */
  readonly listChanges: (config?: ResetConfig) => readonly ResetPath[];
  /** Why `reset(config)` would refuse its `to`; empty when it would run. */
  readonly listResetRefusals: (config?: ResetConfig) => readonly ResetRefusal[];
  /**
   * Where `reset(config)` lands, as the adapter's href: what a reset link
   * leads to. Null without an address, where `at` leaves the query out, or
   * where the source refuses `to`.
   */
  readonly spellResetHref: (config?: ResetConfig) => string | null;
  /**
   * The query as it stands, spelled: the `query` a server hands the client
   * beside its `initialState`, or what an application keeps. Never the
   * arrangement or the selection.
   */
  readonly readSnapshot: () => InitialState;
};

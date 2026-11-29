import {
  createQueryCoordinator,
  type DataViewsState,
  readWithheld,
} from "../coordinator/index.js";
import {
  createMemoryNavigation,
  type HistoryMode,
  type NavigationAdapter,
} from "../navigation/index.js";
import {
  createBatch,
  createChannel,
  protectChannel,
} from "../observable/index.js";
import { createPresentation } from "../presentation/index.js";
import type {
  Predicate,
  PredicateOperator,
  PredicateRef,
} from "../query/index.js";
import {
  type Applicability,
  EMPTY_ROW_MODEL,
  type RowModel,
  type RowRecord,
} from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { createSelection } from "../selection/index.js";
import { copyCapabilities } from "../source/index.js";
import type { QueryDestination } from "../store/index.js";
import { createSavedViews } from "../views/index.js";
import { omitArrangementParams } from "../wire/index.js";
import createActionRunner from "./createActionRunner.js";
import createProviderStore from "./createProviderStore.js";
import createQueryCommands from "./createQueryCommands.js";
import createRecordTyping from "./createRecordTyping.js";
import createRequestCompleter from "./createRequestCompleter.js";
import listCarriedIssues from "./listCarriedIssues.js";
import observePorts from "./observePorts.js";
import readStartingPoint from "./readStartingPoint.js";
import registerProviderHost from "./registerProviderHost.js";
import resolveHistoryPolicy from "./resolveHistoryPolicy.js";
import runSource from "./runSource.js";
import spellLocation from "./spellLocation.js";
import syncLocation from "./syncLocation.js";
import type {
  DataViewsProvider,
  DataViewsProviderConfig,
  PortRun,
  ProviderHost,
  Transition,
} from "./types.js";

/**
 * The read side of a navigation adapter, its `spellHref` included when it has
 * one, called through rather than unbound: an adapter may reach its own
 * state through `this`.
 */
const readSideOf = (
  navigation: NavigationAdapter,
): ProviderHost["navigation"] => {
  const { spellHref } = navigation;
  return {
    read: () => navigation.read(),
    subscribe: (listener) => navigation.subscribe(listener),
    ...(spellHref === undefined
      ? {}
      : {
          spellHref: (params: URLSearchParams) =>
            spellHref.call(navigation, params),
        }),
  };
};

/**
 * Create the DataViews provider: the one owner of a collection's state and
 * of the ports that feed it. It assembles the query coordinator, the
 * selection, the row model and the record typing over the collection it is
 * given, holds their state in one store, reads the source's capabilities
 * once, and drives the source, the navigation, the persistor and the saved
 * views itself — an application hands it the ports and mounts. Given no
 * navigation, it keeps the query in a memory adapter of its own, which
 * spells no destination. Every move commits once: the store's groups take
 * their values, and only then does any listener hear.
 *
 * Construction reads the location once — the query it carries, decoded as the
 * location loop decodes it, is where the provider stands and what it refused is
 * on the query state's `refused` — and starts nothing: no subscription and no request, so a server
 * render carries the URL's query and stays quiet. `observe()` is ref-counted:
 * the first observer adopts the location, starts source execution, the location
 * loop, the presentation and the views, and asks for a page when nothing is
 * pending after that — the first page from idle, the current one again after a
 * problem, while ready rows nothing ran are taken up; the last release stops
 * all of it, and the next observer starts it again.
 *
 * @note Impure by design: the provider is the one place the collection's
 * state lives, and observing it starts its ports — subscriptions on the
 * location, the store and the source's client.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createDataViewsProvider<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  config: DataViewsProviderConfig<TFields, TRow>,
): DataViewsProvider<TFields, TRow> {
  const { collection, source } = config;
  // Copied once, so the declaration cannot change under the provider: what
  // a control reads is what the run checks requests against.
  const capabilities = copyCapabilities(source.capabilities);
  // Asked for once and for every request, so a facet the source does not
  // compute is refused here, before anything executes.
  const facets = Object.freeze([...new Set<string>(config.facets ?? [])]);
  for (const field of facets) {
    if (!capabilities.facets.includes(field)) {
      throw new Error(`this source declares no facet for "${field}"`);
    }
  }
  // A choice whose options are the server's is offered only from its facet:
  // one the source filters but nobody asks the facet of would offer nothing,
  // and say nothing about why.
  for (const definition of collection.schema.fields) {
    if (
      definition.kind === "choices" &&
      definition.options === undefined &&
      Object.hasOwn(capabilities.filter, definition.field) &&
      !facets.includes(definition.field)
    ) {
      throw new Error(
        `the options of "${definition.field}" are the server's, so the provider must ask for its facet`,
      );
    }
  }
  // Where the query is projected: the adapter given, or memory.
  const navigation: NavigationAdapter =
    config.navigation ?? createMemoryNavigation();
  // Where the provider starts: the initial state and the location read once,
  // with nothing subscribed and nothing requested, so a server render
  // carries the URL's query.
  const keepsViews = config.views !== undefined;
  const starting = readStartingPoint({
    collection,
    capabilities,
    navigation,
    initialState: config.initialState,
    keepsViews,
  });
  // One commit per move: what every group of the store belongs to.
  const batch = createBatch();
  const coordinator = createQueryCoordinator<TRow>({
    start: starting.start,
    initial: starting.initial,
    withheld: starting.withheld,
  });
  const openView = createChannel<string | null>(starting.view);
  const selection = createSelection();
  const state = createChannel<DataViewsState<TRow>>(coordinator.state, {
    equals: (a, b) => a === b,
  });
  const rows = createChannel<RowModel<TRow>>(EMPTY_ROW_MODEL);
  /** The read side of the rows, handed to everything but the completer. */
  const rowsView = protectChannel(rows);
  const recordTyping =
    collection.types === null
      ? null
      : createRecordTyping<TFields, TRow>({
          collection,
          selection,
          rows: rowsView,
        });

  const publishState = (): void => {
    state.set(coordinator.state);
  };

  const transitions = createChannel<Transition | null>(null);
  const history = resolveHistoryPolicy(config.history);
  const {
    listRefusals,
    applyCommand,
    adopt,
    refresh: issueRefresh,
  } = createQueryCommands({
    coordinator,
    capabilities,
    source,
    publish: publishState,
    transitions,
    history,
    view: openView,
  });

  const complete = createRequestCompleter({
    coordinator,
    rows,
    identify: collection.identify,
    recordTyping,
    publish: publishState,
  });

  // Every command the ports and the bindings call commits once, as the
  // store's own commands do.
  const host: ProviderHost<TFields, TRow> = {
    collection,
    capabilities,
    state: protectChannel(state),
    listRefusals,
    setPredicate: (predicate: Predicate, nth?: number, history?: HistoryMode) =>
      batch.run(() =>
        applyCommand({ kind: "setPredicate", predicate, nth }, history),
      ),
    addPredicate: (predicate: Predicate, history?: HistoryMode) =>
      batch.run(() =>
        applyCommand({ kind: "addPredicate", predicate }, history),
      ),
    removePredicate: (
      field: string,
      operator: PredicateOperator,
      nth?: number,
    ) =>
      batch.run(() =>
        applyCommand({ kind: "removePredicate", field, operator, nth }),
      ),
    editPredicates: (
      remove: readonly PredicateRef[],
      add: readonly Predicate[],
    ) => batch.run(() => applyCommand({ kind: "editPredicates", remove, add })),
    refresh: () => batch.run(issueRefresh),
    adopt: (query, cause, view, withheld) =>
      batch.run(() => adopt(query, cause, view, withheld)),
    view: protectChannel(openView),
    transitions: protectChannel(transitions),
    navigation: readSideOf(navigation),
    clearRefused(parameter: string): void {
      const issue = sync.issues
        .get()
        .find((refused) => refused.parameter === parameter);
      if (issue === undefined) {
        return;
      }
      batch.run(() => {
        sync.clearRefused(
          parameter,
          issue.field === null ? history.search : history.filter,
        );
      });
    },
    complete: (requestId, completion) =>
      batch.run(() => complete(requestId, completion)),
    reset: () => {
      batch.run(reset);
    },
    readApplicability(field: string, row: TRow): Applicability {
      return recordTyping?.readApplicability(field, row) ?? "applies";
    },
    readRecordType(id: string): string | null {
      return recordTyping?.readRecordType(id) ?? null;
    },
  };

  const presentation = createPresentation({
    store: config.persistor,
    // The arrangement a followed link carries, with the view it named.
    linked: starting.linked,
    opening: starting.view,
  });
  const views =
    config.views === undefined
      ? null
      : createSavedViews({
          host: {
            schema: collection.schema,
            capabilities,
            state: host.state,
            view: host.view,
            transitions: host.transitions,
            // A view's query is the view's authority, moved with its name.
            adopt,
          },
          store: config.views,
          presentation,
          batch,
        });
  const sync = syncLocation({
    host,
    // Each move the adapter announces is adopted as one commit.
    navigation: {
      read: () => navigation.read(),
      navigate: (params, options) => navigation.navigate(params, options),
      subscribe: (listener) =>
        navigation.subscribe(() => {
          batch.run(listener);
        }),
    },
    keepsViews,
    // Frozen, as every report the channel publishes is.
    issues: Object.freeze([...starting.issues]),
    arrange: (arranged) => {
      presentation.adoptLink(arranged);
    },
  });
  const run = runSource({ host, source, facets });

  const runAction = createActionRunner({ source, capabilities, selection });

  /**
   * The ports, the location first: adopting it issues the request the source
   * then executes, so the first page answers the location's query and never the
   * snapshot's. Ready rows nothing ran — drawn by `refresh()` before hydrating,
   * or left by a released observation — are taken up by the source run under
   * the request they answer, so the source is live again with no request and no
   * `refreshing` flash. Any other provider with no request in flight after the
   * ports start is asked for its page: the first page when it is idle, or the
   * current one again after a problem. An adoption that issued a request, or
   * one the source refused at once, has already answered for the observation
   * and is not asked again.
   */
  const ports: PortRun[] = [sync, run, presentation];
  if (views !== null) {
    ports.push(views);
  }
  let before = coordinator.state;
  const observation = observePorts({
    ports,
    runAfterStart() {
      const { pendingRequestId, result } = coordinator.state;
      if (
        pendingRequestId === null &&
        coordinator.state === before &&
        // Ready rows are the source run's to take up, not to ask for again,
        // and a withheld query is never asked for.
        result.status !== "ready" &&
        readWithheld(coordinator.state).length === 0
      ) {
        issueRefresh();
      }
    },
  });

  /**
   * A destination spelled as the adapter would carry it, the adapter's
   * other parameters preserved, or null without an href.
   */
  const spellHref = (destination: QueryDestination): string | null => {
    const { spellHref: href } = navigation;
    // Without an href there is nowhere for a destination to lead.
    if (href === undefined) {
      return null;
    }
    const params = navigation.read();
    const spelled = spellLocation({
      schema: collection.schema,
      query: { slice: destination.slice, window: destination.window },
      view: destination.view === undefined ? openView.get() : destination.view,
      // A table's arrangement is the server's alone to carry, for a reader
      // without scripts: observed, it lives in the preferences.
      preserve:
        observation.observers > 0 ? omitArrangementParams(params) : params,
      // A destination drawn over a withheld query keeps the refused clauses
      // it does not replace, so following it widens nothing.
      carry: {
        keys: listCarriedIssues(
          readWithheld(coordinator.state),
          coordinator.state.slice,
          destination.slice,
        ).map((issue) => issue.parameter),
        applied: coordinator.state.slice,
      },
    });
    return href.call(navigation, spelled);
  };

  /** The next generation, from where the provider started. */
  function reset(): void {
    coordinator.reset();
    rows.set(EMPTY_ROW_MODEL);
    selection.clear();
    recordTyping?.forget();
    views?.forget();
    openView.set(null);
    publishState();
    // Announced whether or not anything observes: the next observation
    // reads that the last move was a reset, and writes where the provider
    // started over a location still carrying the query from before.
    const { slice, window } = coordinator.state;
    transitions.set({
      query: { slice, window },
      cause: "reset",
      history: history.reset,
    });
    // An observed provider is asked for the new generation's first page
    // as it was for the first one; an unobserved one waits for its
    // first observer, which asks then.
    if (observation.observers > 0) {
      issueRefresh();
    }
  }

  const store = createProviderStore({
    batch,
    state: host.state,
    view: host.view,
    refused: sync.issues,
    rows: rowsView,
    selection,
    presentation,
    commands: {
      setSearch: (search) => applyCommand({ kind: "setSearch", search }),
      setSort: (sort) => applyCommand({ kind: "setSort", sort }),
      setGroup: (group) => applyCommand({ kind: "setGroup", group }),
      setCollapsed: (collapsed) =>
        applyCommand({ kind: "setCollapsed", collapsed }),
      navigateWindow: (window) =>
        applyCommand({ kind: "navigateWindow", ...window }),
      setPredicate: (predicate, nth) => host.setPredicate(predicate, nth),
      addPredicate: (predicate) => host.addPredicate(predicate),
      removePredicate: ({ field, operator, nth }) =>
        host.removePredicate(field, operator, nth),
      editPredicates: ({ remove, add }) => host.editPredicates(remove, add),
      clear: (paths) => applyCommand({ kind: "clear", paths }),
      listRefusals,
      spellHref,
    },
    readSnapshot: () => {
      const { slice, window } = coordinator.state;
      return Object.freeze({
        // What the URL carries, spelled as the location spells it.
        query: spellLocation({
          schema: collection.schema,
          query: { slice, window },
          view: openView.get(),
          preserve: new URLSearchParams(),
        }).toString(),
      });
    },
  });

  const provider: DataViewsProvider<TFields, TRow> = {
    collection,
    capabilities,
    store,
    views,
    refresh(): void {
      // A withheld query is never asked for: its rows would be wider than
      // the link asked for.
      if (readWithheld(coordinator.state).length > 0) {
        return;
      }
      batch.run(() => {
        issueRefresh();
        // Unobserved, the source is read here: one that answers from what
        // it holds has published before this returns.
        run.completePending();
      });
    },
    runAction,
    observe(): () => void {
      // What the state was before the ports started, for `runAfterStart`.
      before = coordinator.state;
      return batch.run(() => observation.observe());
    },
  };
  registerProviderHost(provider, host);
  return provider;
}

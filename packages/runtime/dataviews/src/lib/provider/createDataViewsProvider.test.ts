import { describe, expect, it, vi } from "vitest";
import {
  answerWith,
  buildPage,
  type ContainerInstance as Container,
  createCountingViewStore,
  createManualSource,
  createRecordingNavigation,
  createStandInPersistor,
  createStandInViewStore,
  type Instance,
  type UuidRow as Keyed,
  type SparseMachine as Machine,
  NOTHING_DECLARED,
  type VirtualMachineInstance as VirtualMachine,
  waitForState,
} from "../../../testing/index.js";
import { type ActionOutcome, createActionRunner } from "../action/index.js";
import { createCollection } from "../collection/index.js";
import {
  createMemoryNavigation,
  createRequestNavigation,
  type NavigationAdapter,
} from "../navigation/index.js";
import type { Persistor } from "../presentation/index.js";
import {
  DEFAULT_WINDOW,
  EMPTY_SLICE,
  type Predicate,
  type Slice,
} from "../query/index.js";
import type { Completion, SourceDelivery } from "../result/index.js";
import type { RowIdentifier } from "../rows/index.js";
import {
  createArraySource,
  declareCapabilities,
  type SourceActionRunner,
  type SourceCapabilities,
} from "../source/index.js";
import type { InitialState } from "../store/index.js";
import { createSavedViews, type ViewStore } from "../views/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import isDataViewsProvider from "./isDataViewsProvider.js";
import readProviderHost from "./readProviderHost.js";

/** The machines collection, over the identity given or the row's own `id`. */
const createMachineCollection = (
  identify: RowIdentifier<Machine> = (row) => row.id,
) =>
  createCollection({
    fields: [
      { field: "status", kind: "choices", options: ["failed", "cancelled"] },
      { field: "cpu", kind: "number", min: 0, max: 64 },
      { field: "owner", kind: "presence" },
      { field: "updated", kind: "date" },
      { field: "name", kind: "text" },
    ],
    identify,
  });

const machines = createMachineCollection();

/** Everything the fixture queries need: a status filter, search and two sortable fields. */
const permissive: SourceCapabilities = declareCapabilities(machines, {
  filter: { status: ["isAny"], cpu: ["gte", "lte"] },
  search: ["name"],
  sort: { fields: ["cpu", "updated"], terms: 2 },
  counts: { pageable: "exact", matched: "exact" },
});

const buildDelivered = <TRow extends object>(
  rows: readonly TRow[],
): SourceDelivery<TRow> => ({ status: "succeeded", page: buildPage(rows) });

const FAILED: Completion<Machine> = {
  status: "failed",
  failure: { reason: "offline", cause: null, transient: true },
};

const REFUSED: Completion<Machine> = {
  status: "refused",
  refusals: [
    {
      part: "sort",
      code: "undeclared-field",
      field: "cpu",
      operator: null,
      reason: 'field "cpu" cannot be ordered',
    },
  ],
};

/** A provider over the machines and a manual source declaring `capabilities`. */
const createMachineProvider = (
  capabilities: SourceCapabilities = permissive,
) => {
  const manual = createManualSource<Machine>({ capabilities });
  const provider = createDataViewsProvider({
    collection: machines,
    source: manual.source,
  });
  return { ...manual, provider, host: readProviderHost(provider) };
};

/** What a provider with no snapshot writes into a location carrying no query. */
const DEFAULT_PARAMS = `page=${DEFAULT_WINDOW.page}&size=${DEFAULT_WINDOW.size}`;

const STATUS_FAILED: Predicate = {
  field: "status",
  operator: "isAny",
  operands: ["failed"],
};

describe("createDataViewsProvider", () => {
  it("assembles the collection, the selection and no views without a store", () => {
    const { provider } = createMachineProvider();
    expect(isDataViewsProvider(provider)).toBe(true);
    expect(isDataViewsProvider({ ...provider })).toBe(false);
    expect(provider.collection).toBe(machines);
    expect(provider.store.visit.state.get().selection.ids.size).toBe(0);
    expect(provider.views).toBeNull();
    // The presentation is always there: in memory, with nothing to report.
    expect(provider.store.preferences.state.get()).toEqual({
      presentation: {},
      own: {},
      presentationReason: null,
    });
    expect(provider.store.answer.state.get().result.status).toBe("idle");
  });

  it("exposes only the public surface", () => {
    const { provider } = createMachineProvider();
    expect(Object.keys(provider).sort()).toEqual([
      "capabilities",
      "collection",
      "observe",
      "refresh",
      "runAction",
      "store",
      "views",
    ]);
    const { store } = provider;
    expect(Object.keys(store).sort()).toEqual([
      "answer",
      "listChanges",
      "listResetRefusals",
      "preferences",
      "query",
      "readSnapshot",
      "reset",
      "visit",
    ]);
    expect(Object.keys(store.query).sort()).toEqual([
      "addPredicate",
      "clear",
      "editPredicates",
      "listRefusals",
      "navigateWindow",
      "removePredicate",
      "setCollapsed",
      "setGroup",
      "setPredicate",
      "setSearch",
      "setSort",
      "spellHref",
      "state",
    ]);
    expect(Object.keys(store.preferences).sort()).toEqual([
      "arrange",
      "refresh",
      "state",
    ]);
    expect(Object.keys(store.visit.selection).sort()).toEqual([
      "add",
      "clear",
      "remove",
      "set",
      "toggle",
    ]);
    expect(Object.keys(store.answer)).toEqual(["state"]);
    for (const removed of [
      "dispose",
      "complete",
      "adopt",
      "fields",
      "schema",
      "types",
      "readApplicability",
      "readRecordType",
      "invokeAction",
      "rotateScope",
    ]) {
      expect(provider).not.toHaveProperty(removed);
    }
  });

  it("hands every channel outward read-only", () => {
    const { provider, host } = createMachineProvider();
    for (const channel of [
      provider.store.query.state,
      provider.store.answer.state,
      provider.store.visit.state,
      host.state,
    ]) {
      expect(Object.isFrozen(channel)).toBe(true);
      expect(channel).not.toHaveProperty("set");
      expect(Object.keys(channel)).toEqual(["get", "subscribe"]);
    }
  });

  it("hands the selection's and the views' state outward read-only", () => {
    const { store } = createCountingViewStore();
    const { source } = createManualSource<Machine>({
      capabilities: permissive,
    });
    const provider = createDataViewsProvider({
      collection: machines,
      source,
      views: createSavedViews(store),
    });
    if (provider.views === null) {
      throw new Error("expected views over the store given");
    }
    for (const channel of [
      provider.views.state,
      provider.store.preferences.state,
    ]) {
      expect(Object.isFrozen(channel)).toBe(true);
      expect(channel).not.toHaveProperty("set");
      expect(Object.keys(channel)).toEqual(["get", "subscribe"]);
    }
  });

  it("moves the query by its predicates through the store, one commit each", () => {
    const { provider } = createMachineProvider();
    const { query } = provider.store;
    let heard = 0;
    query.state.subscribe(() => {
      heard += 1;
    });
    expect(query.addPredicate(STATUS_FAILED)).toEqual([]);
    expect(query.state.get().slice.filter).toEqual([STATUS_FAILED]);
    expect(
      query.setPredicate({ ...STATUS_FAILED, operands: ["cancelled"] }, 0),
    ).toEqual([]);
    expect(
      query.editPredicates({
        remove: [{ field: "status", operator: "isAny", nth: 0 }],
        add: [STATUS_FAILED],
      }),
    ).toEqual([]);
    expect(query.state.get().slice.filter).toEqual([STATUS_FAILED]);
    expect(
      query.removePredicate({ field: "status", operator: "isAny", nth: 0 }),
    ).toEqual([]);
    expect(query.state.get().slice.filter).toEqual([]);
    expect(heard).toBe(4);
  });

  it("carries the source's declaration as a frozen copy, never null", () => {
    const { provider, source } = createMachineProvider();
    expect(provider.capabilities).toEqual(source.capabilities);
    expect(provider.capabilities).not.toBe(source.capabilities);
    expect(Object.isFrozen(provider.capabilities)).toBe(true);
    expect(Object.isFrozen(provider.capabilities.sort.fields)).toBe(true);
    expect(
      createMachineProvider(NOTHING_DECLARED).provider.capabilities,
    ).toEqual(NOTHING_DECLARED);
  });

  it("pairs the provider with its host, and nothing else", () => {
    const { provider, host } = createMachineProvider();
    expect(readProviderHost(provider)).toBe(host);
    expect(host.collection).toBe(machines);
    expect(host.capabilities).toBe(provider.capabilities);
    expect(() => readProviderHost({} as never)).toThrow(
      "readProviderHost requires a provider created by createDataViewsProvider",
    );
    // A structural copy is not the provider this package built.
    expect(() => readProviderHost({ ...provider })).toThrow();
  });

  it("subscribes to nothing at construction", () => {
    const { source, calls } = createManualSource<Machine>({
      capabilities: permissive,
    });
    const { navigation, countSubscriptions } = createRecordingNavigation();
    const views = createCountingViewStore();
    const provider = createDataViewsProvider({
      collection: machines,
      source,
      navigation,
      views: createSavedViews(views.store),
    });
    expect(calls).toHaveLength(0);
    expect(countSubscriptions()).toBe(0);
    expect(views.subscribers).toBe(0);
    expect(provider.store.answer.state.get().result.status).toBe("idle");
    expect(provider.store.answer.state.get().pendingRequestId).toBeNull();
    expect(navigation.read().toString()).toBe("");
  });

  describe("createDataViewsProvider construction", () => {
    it("stands on the location's query, read once, subscribing to and requesting nothing", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const recorded = createRecordingNavigation({
        params:
          "tab=inventory&status=failed&sort=cpu__desc&page=2&size=10&owner__isSet=1",
      });
      const views = createCountingViewStore();
      const readPresentation = vi.fn<Persistor["readPresentation"]>();
      const hearPresentation = vi.fn<Persistor["subscribe"]>();
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: recorded.navigation,
        views: createSavedViews(views.store),
        persistor: createStandInPersistor({
          readPresentation,
          subscribe: hearPresentation,
        }),
      });
      expect(readPresentation).not.toHaveBeenCalled();
      expect(hearPresentation).not.toHaveBeenCalled();
      expect(recorded.countReads()).toBe(1);
      expect(recorded.countSubscriptions()).toBe(0);
      expect(recorded.writes).toEqual([]);
      expect(views.subscribers).toBe(0);
      expect(calls).toHaveLength(0);
      const state = readProviderHost(provider).state.get();
      expect(state.slice.filter).toEqual([
        { field: "status", operator: "isAny", operands: ["failed"] },
      ]);
      expect(state.slice.sort).toEqual([{ field: "cpu", direction: "desc" }]);
      expect(state.window).toMatchObject({ page: 2, size: 10 });
      expect(state.pendingRequestId).toBeNull();
      // The clause the source cannot filter by is left out and reported, and
      // the query it would have narrowed is withheld rather than run wider.
      expect(
        provider.store.query.state
          .get()
          .refused.map((issue) => issue.parameter),
      ).toEqual(["owner__isSet"]);
      expect(state.result.status).toBe("failed");
      expect(state.result.problem?.status).toBe("refused");
    });

    it("reads no store when built from an initial state naming an open view", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const list = vi.fn<ViewStore["list"]>();
      const listen = vi.fn<ViewStore["subscribe"]>();
      const readPresentation = vi.fn<Persistor["readPresentation"]>();
      const hear = vi.fn<Persistor["subscribe"]>();
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        views: createSavedViews(
          createStandInViewStore({ list, subscribe: listen }),
        ),
        persistor: createStandInPersistor({
          readPresentation,
          subscribe: hear,
        }),
        initialState: {
          query: "view=v1&status=failed",
        },
      });
      expect(list).not.toHaveBeenCalled();
      expect(listen).not.toHaveBeenCalled();
      expect(readPresentation).not.toHaveBeenCalled();
      expect(hear).not.toHaveBeenCalled();
      expect(calls).toHaveLength(0);
      // What it stands on, read from the initial state alone; no
      // arrangement comes with it.
      expect(readProviderHost(provider).view.get()).toBe("v1");
      expect(provider.store.preferences.state.get().presentation).toEqual({});
    });

    it("stands on the initial state's query when the location carries no query", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation({ params: "tab=inventory" }),
        initialState: { query: "q=web" },
      });
      expect(provider.store.query.state.get().slice.search).toBe("web");
      expect(provider.store.query.state.get().refused).toEqual([]);
    });

    it("asks once for the query it stood on, writing nothing back", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const recorded = createRecordingNavigation({
        params: "status=failed&page=2&size=10",
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: recorded.navigation,
      });
      const constructed = readProviderHost(provider).state.get();
      const release = provider.observe();
      expect(calls).toHaveLength(1);
      expect(calls.at(0)?.request.slice).toBe(constructed.slice);
      expect(calls.at(0)?.request.window.page).toBe(2);
      expect(recorded.writes).toEqual([]);
      release();
    });

    it("adopts a location moved before the first observer before taking up rows drawn for the old query", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
        answer: answerWith([{ id: "m-1" }]),
      });
      const recorded = createRecordingNavigation({
        params: "status=failed&page=1&size=50",
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: recorded.navigation,
      });
      provider.refresh();
      expect(calls).toHaveLength(0);
      recorded.move("status=cancelled&page=1&size=50");
      const release = provider.observe();
      // One execution, of the query the location moved to: the rows drawn for
      // the old one are never asked for again.
      expect(calls).toHaveLength(1);
      expect(calls.at(0)?.request.slice.filter).toEqual([
        { field: "status", operator: "isAny", operands: ["cancelled"] },
      ]);
      release();
    });

    it("lets a location moved before the first observer win", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const recorded = createRecordingNavigation({
        params: "status=failed&page=2&size=10",
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: recorded.navigation,
      });
      recorded.move("status=cancelled&size=10");
      const release = provider.observe();
      expect(calls).toHaveLength(1);
      expect(calls.at(0)?.request.slice.filter).toEqual([
        { field: "status", operator: "isAny", operands: ["cancelled"] },
      ]);
      expect(calls.at(0)?.request.window.page).toBe(1);
      expect(
        provider.store.query.state.get().slice.filter.at(0)?.operands,
      ).toEqual(["cancelled"]);
      release();
    });

    it("resets to where it started, never to the query the location carried", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation({ params: "status=failed" }),
      });
      provider.store.reset();
      expect(provider.store.query.state.get().slice).toEqual(EMPTY_SLICE);
    });
  });

  describe("createDataViewsProvider observe", () => {
    it("starts on the first observer and stops on the last release", () => {
      const { source, calls, callAt } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const navigation = createMemoryNavigation();
      const views = createCountingViewStore();
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation,
        views: createSavedViews(views.store),
      });
      const releaseFirst = provider.observe();
      const releaseSecond = provider.observe();
      // One start for two observers: the source executes once.
      expect(calls).toHaveLength(1);
      expect(views.subscribers).toBe(1);
      expect(provider.views?.state.get().listing.status).toBe("pending");
      const first = callAt(0);

      releaseFirst();
      releaseFirst();
      expect(first.releases).toBe(0);
      expect(views.subscribers).toBe(1);

      releaseSecond();
      expect(first.releases).toBe(1);
      expect(views.subscribers).toBe(0);

      // The request is still pending, so the next observer executes it again.
      const releaseThird = provider.observe();
      expect(calls).toHaveLength(2);
      expect(callAt(1).request.requestId).toBe(first.request.requestId);
      expect(callAt(1).request.slice).toEqual(first.request.slice);
      releaseThird();
      expect(callAt(1).releases).toBe(1);

      // The location loop is stopped too: an external change is not adopted.
      navigation.navigate(
        new URLSearchParams(`status=failed&${DEFAULT_PARAMS}`),
        { history: "replace" },
      );
      expect(provider.store.query.state.get().slice.filter).toEqual([]);
      expect(calls).toHaveLength(2);
    });

    it("asks the source for the location's query first, and once", () => {
      const { source, calls, callAt } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const navigation = createMemoryNavigation({ params: "status=failed" });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation,
      });
      const release = provider.observe();
      // No request for the default query followed by a second fetch for the
      // location.
      expect(calls).toHaveLength(1);
      expect(callAt(0).request.slice.filter).toEqual([STATUS_FAILED]);
      expect(callAt(0).request.window).toEqual(DEFAULT_WINDOW);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        STATUS_FAILED,
      ]);
      expect(provider.store.answer.state.get().pendingRequestId).toBe(
        callAt(0).request.requestId,
      );
      expect(navigation.read().toString()).toBe(
        `status=failed&${DEFAULT_PARAMS}`,
      );
      release();
    });

    it("writes the default query into a location carrying no query, and asks once", () => {
      const { source, calls, callAt } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const navigation = createMemoryNavigation({ params: "tab=machines" });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation,
      });
      const release = provider.observe();
      expect(calls).toHaveLength(1);
      expect(callAt(0).request.slice).toEqual(EMPTY_SLICE);
      // The host's own parameter survives beside the default query.
      expect(navigation.read().toString()).toBe(
        `tab=machines&${DEFAULT_PARAMS}`,
      );
      release();
    });

    it("publishes what the source delivers and refreshes over retained rows", () => {
      const { provider, callAt, calls } = createMachineProvider();
      const release = provider.observe();
      callAt(0).deliver(buildDelivered([{ id: "m-1" }]));
      expect(provider.store.answer.state.get().result.status).toBe("ready");
      expect(provider.store.answer.state.get().rows.ids).toEqual(["m-1"]);
      expect(provider.refresh()).toBeUndefined();
      expect(calls).toHaveLength(2);
      expect(provider.store.answer.state.get().result.status).toBe(
        "refreshing",
      );
      expect(provider.store.answer.state.get().rows.ids).toEqual(["m-1"]);
      callAt(1).deliver(buildDelivered([{ id: "m-2" }]));
      expect(provider.store.answer.state.get().rows.ids).toEqual(["m-2"]);
      release();
    });

    it("reports no issues over the memory default, on a channel that stays empty", () => {
      const { provider } = createMachineProvider();
      expect(provider.store.query.state.get().refused).toEqual([]);
      expect(Object.isFrozen(provider.store.query.state.get().refused)).toBe(
        true,
      );
      const release = provider.observe();
      provider.store.query.setSearch("yak");
      expect(provider.store.query.state.get().refused).toEqual([]);
      release();
    });

    it("reports a location clause the source refuses as an issue", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: NOTHING_DECLARED,
      });
      const navigation = createMemoryNavigation({ params: "status=failed" });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation,
      });
      const refused = [
        {
          parameter: "status",
          field: "status",
          code: "undeclared-field",
          reason: 'field "status" cannot be filtered',
        },
      ];
      // Reported from the read at construction, and again once observed.
      expect(provider.store.query.state.get().refused).toEqual(refused);
      const release = provider.observe();
      expect(provider.store.query.state.get().refused).toEqual(refused);
      // The refused clause never reaches the source, and nor does the wider
      // query leaving it out would make: nothing runs while it stands.
      expect(calls).toHaveLength(0);
      release();
    });
  });

  describe("createDataViewsProvider open view", () => {
    it("reads the open view with the query it stands on: the location's, or else the initial state's", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const initialState = { query: "view=v2&status=cancelled" };
      const located = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createRequestNavigation({
          url: "/machines?view=v1&status=failed",
        }),
        views: createSavedViews(createStandInViewStore()),
        initialState,
      });
      const host = readProviderHost(located);
      expect(host.view.get()).toBe("v1");
      // Carried in what a server hands the client, and in every destination.
      expect(located.store.readSnapshot()).toEqual({
        query: "view=v1&status=failed&page=1&size=50",
      });
      expect(
        located.store.query.spellHref({
          slice: EMPTY_SLICE,
          window: DEFAULT_WINDOW,
        }),
      ).toBe("/machines?view=v1&page=1&size=50");
      // A destination naming another view, or none, spells that one.
      expect(
        located.store.query.spellHref({
          slice: EMPTY_SLICE,
          window: DEFAULT_WINDOW,
          view: null,
        }),
      ).toBe("/machines?page=1&size=50");
      const restored = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation(),
        views: createSavedViews(createStandInViewStore()),
        initialState,
      });
      expect(readProviderHost(restored).view.get()).toBe("v2");
      expect(
        readProviderHost(
          createDataViewsProvider({ collection: machines, source }),
        ).view.get(),
      ).toBeNull();
      // Handed outward read-only; a reset lands on the initial state's.
      expect(Object.isFrozen(host.view)).toBe(true);
      expect(host.view).not.toHaveProperty("set");
      located.store.reset();
      expect(host.view.get()).toBe("v2");
    });

    it("publishes the adopted query before the open view moves", () => {
      const { host } = createMachineProvider();
      const heard: (readonly Predicate[])[] = [];
      host.view.subscribe(() => {
        heard.push(host.state.get().slice.filter);
      });
      host.adopt(
        {
          slice: { ...EMPTY_SLICE, filter: [STATUS_FAILED] },
          window: DEFAULT_WINDOW,
        },
        "view",
        "v1",
      );
      expect(heard).toEqual([[STATUS_FAILED]]);
    });

    it("announces a move of the open view alone, and nothing when neither moves", () => {
      const { host } = createMachineProvider();
      const heard: string[] = [];
      host.transitions.subscribe(() => {
        const transition = host.transitions.get();
        heard.push(
          `${transition?.cause}:${host.view.get()}:${transition?.history}`,
        );
      });
      const query = { slice: EMPTY_SLICE, window: DEFAULT_WINDOW };
      // Nothing requested for a name: the query stands where it stood.
      expect(host.adopt(query, "view", "v1")).toBeNull();
      host.adopt(query, "view", "v1");
      host.adopt(query, "revert", "v1");
      host.adopt(query, "revert", null);
      expect(heard).toEqual(["view:v1:push", "revert:null:replace"]);
      expect(host.view.get()).toBeNull();
    });
  });

  describe("createDataViewsProvider linked arrangement", () => {
    /** A link a no-JS Settings form left: a foreign key, a query and an arrangement. */
    const LINKED =
      "tab=overview&table.t.order=cpu&table.t.order=status&table.t.hidden=owner&status=failed&page=1&size=50";

    /** The arrangement `LINKED` carries, as presentation keys. */
    const ARRANGED = {
      "table.t.order": ["cpu", "status"],
      "table.t.hidden": ["owner"],
    };

    /** A provider keeping views over a location standing on `href`. */
    const createLinkedProvider = (navigation: NavigationAdapter) =>
      createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
        views: createSavedViews(createCountingViewStore().store),
      });

    it("moves the link's arrangement into preferences on a scripted load and strips it", () => {
      const recording = createRecordingNavigation({ params: LINKED });
      const provider = createLinkedProvider(recording.navigation);
      const release = provider.observe();
      expect(provider.store.preferences.state.get().own).toEqual(ARRANGED);
      // One replace, the query and the foreign key as spelled.
      expect(recording.writes).toEqual([
        ["tab=overview&status=failed&page=1&size=50", "replace"],
      ]);
      release();
    });

    it("adopts a link's arrangement on every read, not only the first", () => {
      const recording = createRecordingNavigation({ href: "/machines" });
      const provider = createLinkedProvider(recording.navigation);
      const release = provider.observe();
      // A link the viewer follows once scripts run, then another.
      recording.move(`${LINKED}`);
      expect(provider.store.preferences.state.get().own).toEqual(ARRANGED);
      expect(recording.navigation.read().toString()).toBe(
        "tab=overview&status=failed&page=1&size=50",
      );
      recording.navigation.navigate(
        new URLSearchParams("table.t.hidden=status&page=1&size=50"),
        { history: "push" },
      );
      expect(provider.store.preferences.state.get().own).toEqual({
        ...ARRANGED,
        "table.t.hidden": ["status"],
      });
      expect(recording.navigation.read().toString()).toBe("page=1&size=50");
      release();
    });

    it("adopts a link's arrangement read as an observation starts again", () => {
      const recording = createRecordingNavigation({ href: "/machines" });
      const provider = createLinkedProvider(recording.navigation);
      provider.observe()();
      // Followed while nothing observes: the next observation reads it.
      recording.move(LINKED);
      const release = provider.observe();
      expect(provider.store.preferences.state.get().own).toEqual(ARRANGED);
      expect(recording.navigation.read().toString()).toBe(
        "tab=overview&status=failed&page=1&size=50",
      );
      release();
    });

    it("adopts the arrangement of a location moved before the first observation", () => {
      const recording = createRecordingNavigation({ params: LINKED });
      const provider = createLinkedProvider(recording.navigation);
      // Moved after the provider read it, before anything observed.
      recording.move("table.t.hidden=status&page=1&size=50");
      const release = provider.observe();
      expect(provider.store.preferences.state.get().own).toEqual({
        "table.t.hidden": ["status"],
      });
      expect(recording.navigation.read().toString()).toBe("page=1&size=50");
      release();
    });

    it("writes a link's arrangement to the view it names before the views list", async () => {
      let list: () => void = () => {};
      const listed = new Promise<void>((resolve) => {
        list = resolve;
      });
      const v1 = {
        id: "v1",
        name: "Failed",
        query: "status=failed",
        presentation: {},
        revision: 1,
        pinned: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      };
      const recording = createRecordingNavigation({ href: "/machines" });
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation: recording.navigation,
        views: createSavedViews(
          createStandInViewStore({
            list: () => listed.then(() => ({ views: [v1], unreadable: [] })),
            get: async () => ({ status: "found", view: v1 }),
          }),
        ),
      });
      const release = provider.observe();
      recording.move("view=v1&status=failed&table.t.hidden=owner");
      list();
      const { views } = provider;
      if (views === null) {
        throw new Error("the provider keeps views");
      }
      await waitForState(
        views.state.subscribe,
        () => views.state.get().current?.id === "v1",
        "the view opened",
      );
      expect(provider.store.preferences.state.get().presentation).toEqual({
        "table.t.hidden": ["owner"],
      });
      release();
    });

    it("keeps the view a link opened as it strips the arrangement", () => {
      const recording = createRecordingNavigation({
        params: `view=v1&${LINKED}`,
      });
      const release = createLinkedProvider(recording.navigation).observe();
      expect(recording.writes).toEqual([
        ["view=v1&tab=overview&status=failed&page=1&size=50", "replace"],
      ]);
      release();
    });

    it("strips the arrangement from a link whose refused clause stands", () => {
      const recording = createRecordingNavigation({
        params: "status=melted&table.t.hidden=owner&page=1&size=50",
      });
      const provider = createLinkedProvider(recording.navigation);
      const release = provider.observe();
      expect(provider.store.query.state.get().refused).toHaveLength(1);
      expect(recording.writes).toEqual([
        ["status=melted&page=1&size=50", "replace"],
      ]);
      release();
    });

    it("draws the link's arrangement on the server, writing nothing", () => {
      const recording = createRecordingNavigation({
        params: LINKED,
        href: "/machines",
      });
      const provider = createLinkedProvider(recording.navigation);
      expect(provider.store.preferences.state.get().presentation).toEqual(
        ARRANGED,
      );
      // A no-JS reader's destinations keep the arrangement.
      expect(
        provider.store.query.spellHref({
          slice: EMPTY_SLICE,
          window: DEFAULT_WINDOW,
        }),
      ).toBe(
        "/machines?tab=overview&table.t.order=cpu&table.t.order=status&table.t.hidden=owner&page=1&size=50",
      );
      expect(recording.writes).toEqual([]);
    });

    it("spells no arrangement into a scripted viewer's destinations while the location still carries it", () => {
      // A location whose writes land later: it still reads the link.
      const write = vi.fn<NavigationAdapter["navigate"]>();
      const provider = createLinkedProvider({
        read: () => new URLSearchParams(`view=v1&${LINKED}`),
        navigate: write,
        subscribe: () => () => {},
        spellHref: (params) => `/machines?${params}`,
      });
      const release = provider.observe();
      expect(write).toHaveBeenCalledTimes(1);
      expect(
        provider.store.query.spellHref({
          slice: EMPTY_SLICE,
          window: DEFAULT_WINDOW,
        }),
      ).toBe("/machines?view=v1&tab=overview&page=1&size=50");
      release();
    });
  });

  describe("createDataViewsProvider initial state", () => {
    it("reads the query and its window, never the arrangement or the selection", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
        answer: answerWith([{ id: "m-1" }, { id: "m-2" }]),
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation({
          params: "tab=inventory&status=failed&sort=cpu__desc&page=2&size=10",
        }),
      });
      provider.refresh();
      provider.store.visit.selection.set(["m-1"]);
      provider.store.preferences.arrange({ "table.t.width.cpu": 120 });
      const snapshot = provider.store.readSnapshot();
      // One member, plain JSON: nothing of the arrangement or the selection
      // rides along.
      expect(snapshot).toEqual({
        query: "status=failed&sort=cpu__desc&page=2&size=10",
      });
      expect(Object.isFrozen(snapshot)).toBe(true);
      expect(JSON.stringify(snapshot)).not.toContain("m-1");
    });

    it("starts from an initial state's query, and resets to it", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const initialState = { query: "status=failed&page=3&size=10" };
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        initialState,
      });
      const started = provider.store.query.state.get();
      expect(started.slice.filter).toEqual([
        { field: "status", operator: "isAny", operands: ["failed"] },
      ]);
      expect(started.window).toMatchObject({ page: 3, size: 10 });
      expect(provider.store.answer.state.get().result.status).toBe("idle");
      expect(provider.store.preferences.state.get().presentation).toEqual({});
      expect(started.refused).toEqual([]);
      // What it reads back is what it was handed.
      expect(provider.store.readSnapshot()).toEqual(initialState);
      provider.store.query.setSearch("web");
      provider.store.reset();
      expect(provider.store.query.state.get().slice).toEqual(started.slice);
      expect(provider.store.query.state.get().window).toEqual(started.window);
    });

    it("reports what an initial state's query was refused for, and leaves it out", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        initialState: { query: "status=failed&owner__isSet=1" },
      });
      expect(
        provider.store.query.state.get().slice.filter.map(({ field }) => field),
      ).toEqual(["status"]);
      expect(
        provider.store.query.state
          .get()
          .refused.map(({ parameter }) => parameter),
      ).toEqual(["owner__isSet"]);
      expect(Object.isFrozen(provider.store.query.state.get().refused)).toBe(
        true,
      );
      // Reported through the location sync when there is a location instead.
      const located = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation(),
        initialState: { query: "owner__isSet=1" },
      });
      expect(
        located.store.query.state
          .get()
          .refused.map(({ parameter }) => parameter),
      ).toEqual(["owner__isSet"]);
    });

    it("reports what the location carrying the query refused, never the initial state's refusals", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation({ params: "status=failed" }),
        initialState: { query: "owner__isSet=1" },
      });
      expect(provider.store.query.state.get().refused).toEqual([]);
    });

    it("lets a location carrying a query win over the initial state's", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation: createMemoryNavigation({ params: "status=cancelled" }),
        initialState: {
          query: "status=failed",
        },
      });
      expect(
        provider.store.query.state.get().slice.filter.at(0)?.operands,
      ).toEqual(["cancelled"]);
    });

    it("puts a provider's query back as another left it, and never its arrangement", () => {
      const build = (initialState?: InitialState) =>
        createDataViewsProvider({
          collection: machines,
          source: createManualSource<Machine>({ capabilities: permissive })
            .source,
          initialState,
        });
      const first = build();
      first.store.query.setSort([{ field: "updated", direction: "asc" }]);
      first.store.query.navigateWindow({ page: 4 });
      first.store.preferences.arrange({ "table.t.order": ["cpu", "status"] });
      const second = build(
        JSON.parse(JSON.stringify(first.store.readSnapshot())),
      );
      expect(second.store.query.state.get().slice).toEqual(
        first.store.query.state.get().slice,
      );
      expect(second.store.query.state.get().window).toEqual(
        first.store.query.state.get().window,
      );
      expect(second.store.preferences.state.get().presentation).toEqual({});
    });
  });

  describe("createDataViewsProvider refresh", () => {
    it("publishes a page the source answers within the call, and holds nothing after", () => {
      const { navigation, countSubscriptions } = createRecordingNavigation({
        params: "cpu__gte=4",
      });
      const views = createCountingViewStore();
      const source = createArraySource({
        rows: [
          { id: "m-1", cpu: 2 },
          { id: "m-2", cpu: 8 },
        ],
        collection: machines,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation,
        views: createSavedViews(views.store),
      });
      provider.refresh();
      const state = readProviderHost(provider).state.get();
      expect(state.result.status).toBe("ready");
      expect(state.result.rows).toEqual([{ id: "m-2", cpu: 8 }]);
      expect(state.resultMatchesQuery).toBe(true);
      expect(state.pendingRequestId).toBeNull();
      expect(provider.store.answer.state.get().rows.ids).toEqual(["m-2"]);
      expect(countSubscriptions()).toBe(0);
      expect(views.subscribers).toBe(0);
      // The execution was released: rows changing in the source reach no one.
      source.setRows([{ id: "m-3", cpu: 16 }]);
      expect(readProviderHost(provider).state.get()).toBe(state);
    });

    it("starts nothing for a source that must wait, leaving the request to the first observer", () => {
      const { source, calls, callAt } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
      });
      provider.refresh();
      expect(calls).toHaveLength(0);
      const { pendingRequestId, result } = provider.store.answer.state.get();
      expect(result.status).toBe("pending");
      expect(pendingRequestId).not.toBeNull();
      // The first observer executes the request still pending, once.
      const release = provider.observe();
      expect(calls).toHaveLength(1);
      expect(callAt(0).request.requestId).toBe(pendingRequestId);
      callAt(0).deliver(buildDelivered([{ id: "m-1" }]));
      expect(provider.store.answer.state.get().result.status).toBe("ready");
      release();
    });

    it("is taken up by the first observer over the rows it drew, asking for nothing new", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
        answer: answerWith([{ id: "m-1" }]),
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
      });
      provider.refresh();
      expect(calls).toHaveLength(0);
      const drawn = readProviderHost(provider).state.get();
      const release = provider.observe();
      // Observed, the source is live again under the drawn rows' request.
      expect(calls).toHaveLength(1);
      expect(calls.at(0)?.releases).toBe(0);
      expect(calls.at(0)?.request.requestId).toBe(
        drawn.result.provenance?.requestId,
      );
      expect(readProviderHost(provider).state.get()).toBe(drawn);
      provider.refresh();
      // Observed, a refresh goes through the live run alone.
      expect(calls).toHaveLength(2);
      expect(calls.at(0)?.releases).toBe(1);
      expect(calls.at(1)?.releases).toBe(0);
      release();
    });

    it("publishes the refusal of a query the source cannot run, asking nothing", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
        // The source's own check: what a declaration cannot say.
        listRefusals: () => [
          {
            part: "window",
            code: "unreachable-page",
            field: null,
            operator: null,
            reason: "page 1 cannot be reached",
          },
        ],
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
      });
      provider.refresh();
      expect(calls).toHaveLength(0);
      expect(provider.store.answer.state.get().result.status).toBe("failed");
      expect(provider.store.answer.state.get().result.problem?.status).toBe(
        "refused",
      );
    });
  });

  describe("createDataViewsProvider commands", () => {
    it("navigates the window and replaces sort and search", () => {
      const { provider, calls } = createMachineProvider();
      const release = provider.observe();
      expect(provider.store.query.navigateWindow({ page: 2 })).toEqual([]);
      expect(provider.store.query.state.get().window).toEqual({
        ...DEFAULT_WINDOW,
        page: 2,
      });
      expect(provider.store.query.navigateWindow({ size: 25 })).toEqual([]);
      expect(provider.store.query.state.get().window).toEqual({
        ...DEFAULT_WINDOW,
        page: 2,
        size: 25,
      });
      expect(
        provider.store.query.setSort([{ field: "updated", direction: "desc" }]),
      ).toEqual([]);
      expect(provider.store.query.state.get().slice.sort).toEqual([
        { field: "updated", direction: "desc" },
      ]);
      expect(provider.store.query.setSearch("yak")).toEqual([]);
      expect(provider.store.query.state.get().slice.search).toBe("yak");
      // One request per accepted transition, after the first page's.
      expect(calls).toHaveLength(5);
      release();
    });

    it("issues no request for a command that changes nothing", () => {
      const { provider, calls } = createMachineProvider();
      const release = provider.observe();
      let notifications = 0;
      readProviderHost(provider).state.subscribe(() => {
        notifications += 1;
      });
      expect(provider.store.query.setSearch("")).toEqual([]);
      expect(provider.store.query.navigateWindow({ page: 1 })).toEqual([]);
      expect(provider.store.query.setSort([])).toEqual([]);
      expect(notifications).toBe(0);
      expect(calls).toHaveLength(1);
      release();
    });

    it("refuses a reserved or undeclared command at the boundary", () => {
      const { source, calls } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const navigation = createMemoryNavigation();
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        navigation,
      });
      const release = provider.observe();
      const before = readProviderHost(provider).state.get();
      let notifications = 0;
      readProviderHost(provider).state.subscribe(() => {
        notifications += 1;
      });

      expect(provider.store.query.setGroup([{ field: "status" }])).toEqual([
        {
          part: "group",
          code: "too-many-levels",
          field: null,
          operator: null,
          reason: "this source cannot group",
        },
      ]);
      expect(provider.store.query.setCollapsed([["failed"]])).toEqual([
        {
          part: "window",
          code: "unsupported-collapse",
          field: null,
          operator: null,
          reason: "this source cannot leave collapsed groups out of a page",
        },
      ]);
      expect(
        provider.store.query.setSort([{ field: "name", direction: "asc" }]),
      ).toEqual([
        {
          part: "sort",
          code: "undeclared-field",
          field: "name",
          operator: null,
          reason: 'field "name" cannot be sorted',
        },
      ]);

      // Nothing moved: no publication, no request, no location write.
      expect(readProviderHost(provider).state.get()).toBe(before);
      expect(notifications).toBe(0);
      expect(calls).toHaveLength(1);
      expect(navigation.read().has("group")).toBe(false);
      expect(navigation.read().has("sort")).toBe(false);
      expect(navigation.read().toString()).toBe(DEFAULT_PARAMS);

      // An accepted command moves everything.
      expect(
        provider.store.query.setSort([{ field: "cpu", direction: "asc" }]),
      ).toEqual([]);
      expect(notifications).toBe(1);
      expect(calls).toHaveLength(2);
      expect(navigation.read().getAll("sort")).toEqual(["cpu__asc"]);
      release();
    });

    it("collects the source's own refusals behind the declaration's", () => {
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
        listRefusals: (query) =>
          query.slice.search === null
            ? []
            : [
                {
                  part: "search",
                  code: "unsupported-combination",
                  field: null,
                  operator: null,
                  reason: "search cannot be combined with a filter",
                },
              ],
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
      });
      const search: Slice = { ...EMPTY_SLICE, search: "yak" };
      const refused = provider.store.query.listRefusals({
        slice: search,
        window: DEFAULT_WINDOW,
      });
      expect(refused).toEqual([
        expect.objectContaining({ code: "unsupported-combination" }),
      ]);
      expect(Object.isFrozen(refused)).toBe(true);
      // The declaration's refusal answers alone: the source is not asked.
      expect(
        provider.store.query.listRefusals({
          slice: { ...search, sort: [{ field: "name", direction: "asc" }] },
          window: DEFAULT_WINDOW,
        }),
      ).toEqual([expect.objectContaining({ code: "undeclared-field" })]);
      expect(provider.store.query.setSearch("yak")).toEqual([
        expect.objectContaining({ code: "unsupported-combination" }),
      ]);
      expect(provider.store.query.state.get().slice.search).toBeNull();
    });

    it("throws on a command the grammar rejects", () => {
      const { provider } = createMachineProvider();
      expect(() => provider.store.query.navigateWindow({ page: 0 })).toThrow(
        "page must be a positive integer",
      );
      expect(() => provider.store.query.navigateWindow({ size: -1 })).toThrow(
        "size must be a positive integer",
      );
    });
  });

  describe("createDataViewsProvider host", () => {
    it("adopts an external query and names the request", () => {
      const { provider, host } = createMachineProvider();
      const adopted: Slice = {
        ...EMPTY_SLICE,
        filter: [STATUS_FAILED],
        search: "yak",
      };
      const requestId = host.adopt(
        { slice: adopted, window: DEFAULT_WINDOW },
        "adopt",
        null,
      );
      expect(requestId).not.toBeNull();
      expect(provider.store.answer.state.get().pendingRequestId).toBe(
        requestId,
      );
      expect(provider.store.query.state.get().slice.filter).toEqual([
        STATUS_FAILED,
      ]);
      expect(provider.store.query.state.get().slice.search).toBe("yak");
      expect(provider.store.answer.state.get().result.status).toBe("pending");
    });

    it("adopts an identical query without notifying", () => {
      const { provider, host } = createMachineProvider();
      let notifications = 0;
      readProviderHost(provider).state.subscribe(() => {
        notifications += 1;
      });
      expect(
        host.adopt(
          { slice: EMPTY_SLICE, window: DEFAULT_WINDOW },
          "adopt",
          null,
        ),
      ).toBeNull();
      expect(notifications).toBe(0);
    });

    it("announces every move as a transition carrying its cause and history", () => {
      // Grouping is not declarable yet; the raw record stands in for a source
      // that will honour it, so the group and collapse causes are heard.
      const { provider, host } = createMachineProvider({
        ...permissive,
        group: {
          fields: ["status"],
          levels: 1,
          collapse: true,
          summaries: "none",
        },
      });
      const heard: string[] = [];
      host.transitions.subscribe(() => {
        const transition = host.transitions.get();
        heard.push(`${transition?.cause}:${transition?.history}`);
      });
      expect(host.transitions.get()).toBeNull();
      host.setPredicate(STATUS_FAILED);
      provider.store.query.setSearch("yak");
      provider.store.query.setSort([{ field: "cpu", direction: "asc" }]);
      provider.store.query.navigateWindow({ page: 2 });
      host.removePredicate("status", "isAny");
      provider.store.query.setGroup([{ field: "status" }]);
      provider.store.query.setCollapsed([["failed"]]);
      provider.store.query.setGroup([]);
      host.adopt({ slice: EMPTY_SLICE, window: DEFAULT_WINDOW }, "adopt", null);
      host.adopt(
        { slice: { ...EMPTY_SLICE, search: "web" }, window: DEFAULT_WINDOW },
        "view",
        null,
      );
      provider.store.reset();
      // A refused command and a move to the same place announce nothing.
      expect(
        provider.store.query.setSort([{ field: "owner", direction: "asc" }]),
      ).not.toEqual([]);
      provider.store.query.setSearch("");
      expect(heard).toEqual([
        "filter:push",
        "search:replace",
        "sort:push",
        "window:push",
        "filter:push",
        "group:push",
        "collapse:null",
        "group:push",
        "adopt:null",
        "view:push",
        "reset:replace",
      ]);
      // The transition carries the query it led to.
      expect(host.transitions.get()?.query).toEqual({
        slice: EMPTY_SLICE,
        window: DEFAULT_WINDOW,
      });
    });

    it("enters history by the policy: one mode for all, or per transition", () => {
      const listHeard = (
        provider: ReturnType<typeof createMachineProvider>["provider"],
        moves: (
          provider: ReturnType<typeof createMachineProvider>["provider"],
        ) => void,
      ): (string | null)[] => {
        const host = readProviderHost(provider);
        const modes: (string | null)[] = [];
        host.transitions.subscribe(() => {
          modes.push(host.transitions.get()?.history ?? null);
        });
        moves(provider);
        return modes;
      };
      const makeMoves = (
        provider: ReturnType<typeof createMachineProvider>["provider"],
      ) => {
        provider.store.query.setSearch("yak");
        provider.store.query.setSort([{ field: "cpu", direction: "asc" }]);
        provider.store.query.navigateWindow({ page: 2 });
      };
      const uniform = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        history: "replace",
      });
      expect(listHeard(uniform, makeMoves)).toEqual([
        "replace",
        "replace",
        "replace",
      ]);
      const overridden = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        history: { search: "push", window: "replace" },
      });
      expect(listHeard(overridden, makeMoves)).toEqual([
        "push",
        "push",
        "replace",
      ]);
    });

    it("carries a withheld query's refused clauses into every destination it spells", () => {
      const navigation = createRequestNavigation({
        url: "/machines?status=melted&cpu__gte=4",
      });
      const { query } = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
      }).store;
      const { slice, window } = query.state.get();
      // A new sort over the withheld query keeps what the link was refused.
      expect(
        query.spellHref({
          slice: { ...slice, sort: [{ field: "cpu", direction: "desc" }] },
          window,
        }),
      ).toBe(
        "/machines?status=melted&cpu__gte=4&sort=cpu__desc&page=1&size=50",
      );
    });

    it("carries no refused clause into a destination that replaces it", () => {
      const navigation = createRequestNavigation({
        url: "/machines?status=failed&status=melted",
      });
      const { query } = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
      }).store;
      const { slice, window } = query.state.get();
      // The status the link applied, `failed`, and the one it was refused,
      // `melted`, both stand while the destination leaves the status alone.
      expect(query.spellHref({ slice, window })).toBe(
        "/machines?status=failed&status=melted&page=1&size=50",
      );
      // A destination moving the status replaces the refused clause, and
      // brings back neither value.
      expect(
        query.spellHref({
          slice: {
            ...slice,
            filter: [
              { field: "status", operator: "isNone", operands: ["failed"] },
            ],
          },
          window,
        }),
      ).toBe("/machines?status__isNone=failed&page=1&size=50");
    });

    it("clears one refused clause as the link without it does, and nothing else", () => {
      const navigation = createMemoryNavigation({
        params: "status=failed&status__isNone=melted&page=2",
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({
          capabilities: declareCapabilities(machines, {
            filter: { status: ["isAny", "isNone"] },
          }),
        }).source,
        navigation,
      });
      const release = provider.observe();
      const host = readProviderHost(provider);
      expect(provider.store.answer.state.get().pendingRequestId).toBeNull();
      // Not a refused parameter, or not one the location carries: nothing moves.
      host.clearRefused("status");
      host.clearRefused("cpu__gte");
      expect(navigation.read().toString()).toBe(
        "status=failed&status__isNone=melted&page=2",
      );
      host.clearRefused("status__isNone");
      // The applied set and the page stay, as the no-JS link keeps them.
      expect(navigation.read().toString()).toBe("status=failed&page=2");
      expect(provider.store.query.state.get().refused).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        { field: "status", operator: "isAny", operands: ["failed"] },
      ]);
      expect(provider.store.answer.state.get().pendingRequestId).not.toBeNull();
      release();
    });

    it("clears a refused search", () => {
      const navigation = createMemoryNavigation({ params: "q=a&q=b" });
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
      });
      const release = provider.observe();
      readProviderHost(provider).clearRefused("q");
      expect(navigation.read().has("q")).toBe(false);
      expect(provider.store.query.state.get().refused).toEqual([]);
      release();
    });

    it("clears one clause the initial state was refused, which no location carries", () => {
      const navigation = createMemoryNavigation();
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
        initialState: { query: "status=melted&cpu__gte=many&q=web" },
      });
      const listRefused = () =>
        provider.store.query.state
          .get()
          .refused.map((issue) => issue.parameter);
      const host = readProviderHost(provider);
      expect(listRefused()).toEqual(["status", "cpu__gte"]);
      // Unobserved, and observed: neither moves the location or the query.
      host.clearRefused("status");
      expect(listRefused()).toEqual(["cpu__gte"]);
      expect(provider.store.query.state.get().slice.search).toBe("web");
      const release = provider.observe();
      expect(listRefused()).toEqual(["cpu__gte"]);
      const before = navigation.read().toString();
      host.clearRefused("cpu__gte");
      expect(listRefused()).toEqual([]);
      expect(navigation.read().toString()).toBe(before);
      release();
      // What was cleared is not read back by the next observation.
      const stop = provider.observe();
      expect(listRefused()).toEqual([]);
      stop();
    });

    it("clears a refused clause of a location already spelled in full", () => {
      const navigation = createMemoryNavigation({
        params: "status=melted&page=1&size=50",
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
      });
      const release = provider.observe();
      readProviderHost(provider).clearRefused("status");
      expect(navigation.read().toString()).toBe("page=1&size=50");
      expect(provider.store.query.state.get().refused).toEqual([]);
      release();
    });

    it("spells a query as the location carries it, and nothing without an href", () => {
      const query = {
        slice: { ...EMPTY_SLICE, filter: [STATUS_FAILED] },
        window: { ...DEFAULT_WINDOW, page: 2 },
      };
      expect(
        createMachineProvider().provider.store.query.spellHref(query),
      ).toBeNull();
      const { navigation } = createRecordingNavigation({
        params: "tab=overview&q=old",
        href: "/machines",
      });
      const located = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
      });
      // The host's own parameter survives; the grammar's are the query's.
      expect(located.store.query.spellHref(query)).toBe(
        "/machines?tab=overview&status=failed&page=2&size=50",
      );
      // The read side alone, called through so an adapter keeps its `this`:
      // the location sync is the one writer.
      const side = readProviderHost(located).navigation;
      expect(Object.keys(side).sort()).toEqual([
        "read",
        "spellHref",
        "subscribe",
      ]);
      expect(side.spellHref?.(new URLSearchParams("q=a"))).toBe(
        "/machines?q=a",
      );
      expect(side.read().toString()).toBe("tab=overview&q=old");
      const heard = vi.fn();
      const stop = side.subscribe(heard);
      navigation.navigate(new URLSearchParams("tab=details"), {
        history: "replace",
      });
      expect(heard).toHaveBeenCalledTimes(1);
      stop();
    });

    it("edits the filter through predicate commands", () => {
      const { provider, host } = createMachineProvider();
      expect(host.setPredicate(STATUS_FAILED)).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        STATUS_FAILED,
      ]);
      expect(
        host.setPredicate({
          field: "owner",
          operator: "isSet",
          operands: [true],
        }),
      ).toEqual([expect.objectContaining({ code: "undeclared-field" })]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        STATUS_FAILED,
      ]);
      expect(host.removePredicate("status", "isAny")).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([]);
    });

    it("adds a conjunct beside one at its address, as one filter transition", () => {
      const { provider, host } = createMachineProvider();
      const buildAtLeast = (cores: number): Predicate => ({
        field: "cpu",
        operator: "gte",
        operands: [cores],
      });
      const heard: string[] = [];
      host.transitions.subscribe(() => {
        const transition = host.transitions.get();
        heard.push(`${transition?.cause}:${transition?.history}`);
      });
      expect(host.addPredicate(buildAtLeast(4))).toEqual([]);
      expect(host.addPredicate(buildAtLeast(8), "replace")).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        buildAtLeast(4),
        buildAtLeast(8),
      ]);
      // A conjunct already held commits nothing and writes no entry.
      const before = readProviderHost(provider).state.get();
      expect(host.addPredicate(buildAtLeast(4))).toEqual([]);
      expect(readProviderHost(provider).state.get()).toBe(before);
      expect(heard).toEqual(["filter:push", "filter:replace"]);
      // A conjunct the source cannot run is refused, and nothing moves.
      expect(
        host.addPredicate({
          field: "status",
          operator: "isNone",
          operands: ["a"],
        }),
      ).toEqual([
        expect.objectContaining({
          part: "filter",
          field: "status",
          operator: "isNone",
        }),
      ]);
      expect(readProviderHost(provider).state.get()).toBe(before);
      expect(() =>
        host.addPredicate({ field: "cpu", operator: "gte", operands: [] }),
      ).toThrow("gte predicate needs exactly one operand");
    });

    it("addresses one conjunct by its place, and edits several in one transition", () => {
      const { provider, host } = createMachineProvider();
      const buildAtLeast = (cores: number): Predicate => ({
        field: "cpu",
        operator: "gte",
        operands: [cores],
      });
      host.editPredicates([], [buildAtLeast(8), buildAtLeast(4)]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        buildAtLeast(8),
        buildAtLeast(4),
      ]);
      // Conjunct 1 in canonical order is the bound at 8.
      expect(host.removePredicate("cpu", "gte", 1)).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        buildAtLeast(4),
      ]);
      const heard: string[] = [];
      host.transitions.subscribe(() => {
        heard.push(String(host.transitions.get()?.cause));
      });
      expect(
        host.editPredicates(
          [{ field: "cpu", operator: "gte", nth: 0 }],
          [buildAtLeast(2), STATUS_FAILED],
        ),
      ).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        buildAtLeast(2),
        STATUS_FAILED,
      ]);
      expect(heard).toEqual(["filter"]);
      // A conjunct the query does not hold is a stale reading, and throws.
      expect(() =>
        host.editPredicates([{ field: "cpu", operator: "gte", nth: 1 }], []),
      ).toThrow("cpu gte holds no conjunct 1");
    });

    it("moves a set from one operator to another on its field as one transition", () => {
      const recorded = createRecordingNavigation();
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({
          capabilities: declareCapabilities(machines, {
            filter: { status: ["isAny", "isNone"] },
          }),
        }).source,
        navigation: recorded.navigation,
      });
      const release = provider.observe();
      const host = readProviderHost(provider);
      host.setPredicate(STATUS_FAILED);
      const heard: string[] = [];
      host.transitions.subscribe(() => {
        const transition = host.transitions.get();
        heard.push(`${transition?.cause}:${transition?.history}`);
      });
      const writesBefore = recorded.writes.length;
      expect(
        host.editPredicates(
          [{ field: "status", operator: "isAny", nth: 0 }],
          [{ field: "status", operator: "isNone", operands: ["failed"] }],
        ),
      ).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        { field: "status", operator: "isNone", operands: ["failed"] },
      ]);
      // One step Back returns from, and one write carrying it.
      expect(heard).toEqual(["filter:push"]);
      expect(recorded.writes.slice(writesBefore)).toEqual([
        ["status__isNone=failed&page=1&size=50", "push"],
      ]);
      release();
    });

    it("completes the pending request and publishes the result", () => {
      const { provider, host } = createMachineProvider();
      const requestId = host.refresh();
      expect(host.complete(requestId, buildDelivered([{ id: "m-1" }]))).toBe(
        true,
      );
      const { result } = provider.store.answer.state.get();
      expect(result.status).toBe("ready");
      expect(result.rows).toEqual([{ id: "m-1" }]);
      expect(result.counts).toEqual({
        pageable: { kind: "exact", value: 1 },
        matched: { kind: "exact", value: 1 },
      });
      expect(result.provenance?.requestId).toBe(requestId);
    });

    it("ignores completions of requests it never issued", () => {
      const { provider, host } = createMachineProvider();
      let notifications = 0;
      readProviderHost(provider).state.subscribe(() => {
        notifications += 1;
      });
      expect(host.complete("i999:r9", buildDelivered([{ id: "ghost" }]))).toBe(
        false,
      );
      expect(notifications).toBe(0);
      expect(provider.store.answer.state.get().result.status).toBe("idle");
      expect(provider.store.answer.state.get().rows.ids).toEqual([]);
    });

    it("builds nothing for a delivery of a request already settled", () => {
      const identify = vi.fn((row: Machine) => row.id);
      const { source } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: createMachineCollection(identify),
        source,
      });
      const host = readProviderHost(provider);
      const settled = host.refresh();
      host.complete(settled, buildDelivered([{ id: "m-1" }]));
      identify.mockClear();
      let notifications = 0;
      readProviderHost(provider).state.subscribe(() => {
        notifications += 1;
      });
      expect(host.complete(settled, buildDelivered([{ id: "m-2" }]))).toBe(
        false,
      );
      expect(identify).not.toHaveBeenCalled();
      expect(notifications).toBe(0);
      expect(provider.store.answer.state.get().rows.ids).toEqual(["m-1"]);
    });
  });

  describe("createDataViewsProvider rows", () => {
    it("publishes the shared row model when a request succeeds", () => {
      const { provider, host } = createMachineProvider();
      host.complete(
        host.refresh(),
        buildDelivered([{ id: "m-1" }, { id: "m-2" }]),
      );
      expect(provider.store.answer.state.get().rows.ids).toEqual([
        "m-1",
        "m-2",
      ]);
      expect(provider.store.answer.state.get().rows.findRecord("m-2")).toEqual({
        id: "m-2",
      });
    });

    it("carries the model across a republication of the same records", () => {
      const { provider, host } = createMachineProvider();
      const rows = [{ id: "m-1" }];
      host.complete(host.refresh(), buildDelivered(rows));
      const first = provider.store.answer.state.get().rows;
      host.complete(host.refresh(), buildDelivered([...rows]));
      expect(provider.store.answer.state.get().rows).toBe(first);
    });

    it("fails the whole completion when a record has no usable identity", () => {
      const { provider, host } = createMachineProvider();
      expect(
        host.complete(
          host.refresh(),
          buildDelivered([{ id: "" }, { id: "m-1" }]),
        ),
      ).toBe(true);
      expect(provider.store.answer.state.get().rows.ids).toEqual([]);
      const { result } = provider.store.answer.state.get();
      expect(result.problem).toMatchObject({
        status: "failed",
        failure: {
          reason: "row identity must be a non-empty string",
          transient: false,
          cause: null,
        },
      });
    });

    it("fails a completion whose records claim one identity", () => {
      const { provider, host } = createMachineProvider();
      host.complete(host.refresh(), buildDelivered([{ id: "m-1" }]));
      const retained = provider.store.answer.state.get().rows;
      host.complete(
        host.refresh(),
        buildDelivered([{ id: "m-2" }, { id: "m-2" }]),
      );
      // The rows still answer the query, so they are kept and the refresh is
      // reported as failed over them — never replaced by rows nothing can key.
      expect(provider.store.answer.state.get().rows).toBe(retained);
      expect(provider.store.answer.state.get().result.problem).toMatchObject({
        status: "failed",
        failure: { reason: 'duplicate row id "m-2"' },
      });
    });

    it("identifies records through the collection's identity", () => {
      const keyed = createCollection({
        fields: [{ field: "name", kind: "text" }],
        identify: (row: Keyed) => row.uuid,
      });
      const { source } = createManualSource<Keyed>();
      const provider = createDataViewsProvider({ collection: keyed, source });
      const host = readProviderHost(provider);
      host.complete(host.refresh(), buildDelivered([{ uuid: "a" }]));
      expect(provider.store.answer.state.get().rows.ids).toEqual(["a"]);
    });

    it("retains the row model when a request fails or is refused", () => {
      const { provider, host } = createMachineProvider();
      host.complete(host.refresh(), buildDelivered([{ id: "m-1" }]));
      const retained = provider.store.answer.state.get().rows;
      host.complete(host.refresh(), FAILED);
      expect(provider.store.answer.state.get().rows).toBe(retained);
      expect(provider.store.answer.state.get().result.problem).toEqual(FAILED);
      host.complete(host.refresh(), REFUSED);
      expect(provider.store.answer.state.get().rows).toBe(retained);
      expect(provider.store.answer.state.get().result.problem).toEqual(REFUSED);
    });

    it("discards the row model of a superseded request", () => {
      const { provider, host } = createMachineProvider();
      const stale = host.refresh();
      provider.store.query.setSearch("failed");
      expect(host.complete(stale, buildDelivered([{ id: "m-1" }]))).toBe(false);
      expect(provider.store.answer.state.get().rows.ids).toEqual([]);
    });
  });

  describe("createDataViewsProvider reset", () => {
    it("returns to the snapshot's query and asks for the new generation's first page", () => {
      const { source, calls, callAt } = createManualSource<Machine>({
        capabilities: permissive,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        initialState: { query: "q=yak" },
      });
      const release = provider.observe();
      expect(callAt(0).request.slice.search).toBe("yak");
      callAt(0).deliver(buildDelivered([{ id: "m-1" }]));
      provider.store.visit.selection.set(["m-1"]);
      provider.store.query.setSearch("zebra");
      provider.store.query.navigateWindow({ page: 3 });
      const stale = callAt(2);
      const generation = provider.store.answer.state.get().generation;

      provider.store.reset();

      const reset = readProviderHost(provider).state.get();
      expect(reset.generation).toBe(generation + 1);
      expect(reset.slice.search).toBe("yak");
      expect(reset.window).toEqual(DEFAULT_WINDOW);
      expect(provider.store.answer.state.get().rows.ids).toEqual([]);
      expect(provider.store.visit.state.get().selection.ids.size).toBe(0);
      // Observed, so the new generation's first page is requested at once.
      expect(calls).toHaveLength(4);
      expect(callAt(3).request.slice.search).toBe("yak");
      expect(callAt(3).request.requestId).toBe(reset.pendingRequestId);
      expect(callAt(3).request.requestId).not.toBe(stale.request.requestId);
      expect(stale.releases).toBe(1);

      // The old generation's delivery publishes nothing into the new one.
      stale.deliver(buildDelivered([{ id: "ghost" }]));
      expect(readProviderHost(provider).state.get()).toBe(reset);
      expect(provider.store.answer.state.get().rows.ids).toEqual([]);

      callAt(3).deliver(buildDelivered([{ id: "m-2" }]));
      expect(provider.store.answer.state.get().rows.ids).toEqual(["m-2"]);
      expect(provider.store.answer.state.get().result.status).toBe("ready");
      release();
    });

    it("waits for the first observer when reset while unobserved", () => {
      const { provider, host, calls, callAt } = createMachineProvider();
      host.complete(host.refresh(), buildDelivered([{ id: "m-1" }]));
      provider.store.reset();
      expect(calls).toHaveLength(0);
      expect(provider.store.answer.state.get().result.status).toBe("idle");
      expect(provider.store.answer.state.get().pendingRequestId).toBeNull();
      expect(provider.store.answer.state.get().rows.ids).toEqual([]);
      const release = provider.observe();
      expect(calls).toHaveLength(1);
      expect(callAt(0).request.requestId).toBe(
        provider.store.answer.state.get().pendingRequestId,
      );
      release();
    });
  });

  describe("createDataViewsProvider runAction", () => {
    const acting = declareCapabilities(machines, {
      actions: { stop: { targets: "explicit", limit: 2 } },
    });

    /** A runner failing `m-2` and succeeding every other explicit target. */
    const runTargets: SourceActionRunner = async (request) =>
      request.targets.kind === "explicit"
        ? request.targets.ids.map((target) =>
            target === "m-2"
              ? { target, status: "failed" as const, reason: "busy" }
              : { target, status: "succeeded" as const },
          )
        : [];

    const createActingProvider = (
      runAction: SourceActionRunner = runTargets,
    ) => {
      const spy = vi.fn(runAction);
      const { source } = createManualSource<Machine>({
        capabilities: acting,
        runAction: spy,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        actions: createActionRunner,
      });
      const act = provider.runAction;
      if (act === null) {
        throw new Error("the provider was given actions");
      }
      return { provider, act, runAction: spy };
    };

    it("runs over the selection and keeps only the failures selected", async () => {
      const { provider, act, runAction } = createActingProvider();
      provider.store.visit.selection.set(["m-1", "m-2"]);
      const run = await act({ action: "stop" });
      expect(runAction).toHaveBeenCalledWith({
        action: "stop",
        targets: { kind: "explicit", ids: ["m-1", "m-2"] },
        payload: undefined,
      });
      // Settled: every target has an outcome, and one failure fails the run.
      expect(run).toMatchObject({
        status: "failed",
        targets: ["m-1", "m-2"],
        succeeded: ["m-1"],
        failed: [{ target: "m-2", reason: "busy" }],
      });
      expect([...provider.store.visit.state.get().selection.ids]).toEqual([
        "m-2",
      ]);
    });

    it("captures the targets when the run begins, whatever the selection does after", async () => {
      let settle: ((outcomes: readonly ActionOutcome[]) => void) | null = null;
      const runUntilSettled: SourceActionRunner = () =>
        new Promise((resolve) => {
          settle = resolve;
        });
      const { source } = createManualSource<Machine>({
        capabilities: acting,
        runAction: runUntilSettled,
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        actions: createActionRunner,
      });
      provider.store.visit.selection.set(["m-1"]);
      const pending = provider.runAction?.({ action: "stop" });
      provider.store.visit.selection.add(["m-2"]);
      if (settle === null) {
        throw new Error("the runner was not called");
      }
      (settle as (outcomes: readonly ActionOutcome[]) => void)([
        { target: "m-1", status: "succeeded" },
      ]);
      const run = await pending;
      expect(run?.targets).toEqual(["m-1"]);
      expect([...provider.store.visit.state.get().selection.ids]).toEqual([
        "m-2",
      ]);
    });

    it("takes explicit targets over the selection, with the payload", async () => {
      const { provider, act, runAction } = createActingProvider();
      provider.store.visit.selection.set(["m-1"]);
      const run = await act({
        action: "stop",
        targets: ["m-3"],
        payload: { force: true },
      });
      expect(runAction).toHaveBeenCalledWith({
        action: "stop",
        targets: { kind: "explicit", ids: ["m-3"] },
        payload: { force: true },
      });
      expect(run.status).toBe("succeeded");
      expect(run.targets).toEqual(["m-3"]);
      expect([...provider.store.visit.state.get().selection.ids]).toEqual([
        "m-1",
      ]);
    });

    it("rejects an undeclared action, no targets and too many targets", async () => {
      const { act, runAction } = createActingProvider();
      await expect(act({ action: "delete", targets: ["m-1"] })).rejects.toThrow(
        'this source declares no "delete" action',
      );
      await expect(act({ action: "stop" })).rejects.toThrow(
        '"stop" addresses no record',
      );
      await expect(
        act({ action: "stop", targets: ["a", "b", "c"] }),
      ).rejects.toThrow('"stop" addresses at most 2 records at a time');
      expect(runAction).not.toHaveBeenCalled();
      // Given no actions, a provider runs none.
      expect(createMachineProvider().provider.runAction).toBeNull();
    });

    it("fails every target when the runner throws", async () => {
      const { provider, act } = createActingProvider(async () => {
        throw new Error("gateway down");
      });
      provider.store.visit.selection.set(["m-1", "m-2"]);
      const run = await act({ action: "stop" });
      expect(run.status).toBe("failed");
      expect(run.failed).toEqual([
        { target: "m-1", reason: "gateway down" },
        { target: "m-2", reason: "gateway down" },
      ]);
      expect(provider.store.visit.state.get().selection.ids.size).toBe(2);
    });

    it("fails a target the source reports no outcome for", async () => {
      const { act } = createActingProvider(async () => [
        { target: "m-1", status: "succeeded" },
      ]);
      const run = await act({
        action: "stop",
        targets: ["m-1", "m-4"],
      });
      expect(run.status).toBe("failed");
      expect(run.succeeded).toEqual(["m-1"]);
      expect(run.failed).toEqual([
        { target: "m-4", reason: "the source reported no outcome" },
      ]);
      expect(Object.keys(run).sort()).toEqual([
        "failed",
        "status",
        "succeeded",
        "targets",
      ]);
    });
  });

  describe("createDataViewsProvider record types", () => {
    const instances = createCollection({
      fields: [
        {
          field: "type",
          kind: "choices",
          options: ["container", "virtual-machine"],
        },
        {
          field: "secureboot",
          kind: "choices",
          options: ["true", "false"],
          appliesTo: ["virtual-machine"],
        },
      ],
      identify: (row: Instance) => row.id,
      discriminator: "type",
    });

    const createInstanceProvider = () => {
      const { source } = createManualSource<Instance>();
      const provider = createDataViewsProvider({
        collection: instances,
        source,
      });
      return { provider, host: readProviderHost(provider) };
    };

    const buildContainer = (id: string): Container => ({
      id,
      type: "container",
    });
    const buildMachine = (id: string): VirtualMachine => ({
      id,
      type: "virtual-machine",
    });

    it("reads the declared types off the collection, and null without them", () => {
      const { provider } = createInstanceProvider();
      expect(provider.collection.types).toEqual({
        field: "type",
        names: ["container", "virtual-machine"],
      });
      expect(createMachineProvider().provider.collection.types).toBeNull();
    });

    it("answers whether a field applies to a row", () => {
      const { host } = createInstanceProvider();
      expect(host.readApplicability("secureboot", buildMachine("v-1"))).toBe(
        "applies",
      );
      expect(host.readApplicability("secureboot", buildContainer("c-1"))).toBe(
        "not-applicable",
      );
      expect(host.readApplicability("type", buildContainer("c-1"))).toBe(
        "applies",
      );
    });

    it("fails a completion carrying a row of an undeclared type", () => {
      const { provider, host } = createInstanceProvider();
      host.complete(host.refresh(), buildDelivered([buildMachine("v-1")]));
      const retained = provider.store.answer.state.get().rows;
      const rogue = { id: "x-1", type: "sandbox" } as unknown as Instance;
      expect(host.complete(host.refresh(), buildDelivered([rogue]))).toBe(true);
      // Never displayed: the rows already on screen stay, and the refresh is
      // reported as failed over them.
      expect(provider.store.answer.state.get().rows).toBe(retained);
      expect(provider.store.answer.state.get().result.problem).toMatchObject({
        status: "failed",
        failure: {
          reason: 'record type "sandbox" of row "x-1" is not declared',
          transient: false,
        },
      });
    });

    it("reads no row for a type when the same records come back", () => {
      let reads = 0;
      const counted = new Proxy(
        { id: "v-1", type: "virtual-machine" },
        {
          get(target, key) {
            if (key === "type") {
              reads += 1;
            }
            return Reflect.get(target, key);
          },
        },
      ) as Instance;
      const { host } = createInstanceProvider();
      host.complete(host.refresh(), buildDelivered([counted]));
      const checked = reads;
      expect(checked).toBeGreaterThan(0);
      host.complete(host.refresh(), buildDelivered([counted]));
      // The model came back whole, so its rows were checked once and are not
      // read again: they were already accepted and have not changed since.
      expect(reads).toBe(checked);
    });

    it("remembers the type of a record selected on an earlier page", () => {
      const { provider, host } = createInstanceProvider();
      host.complete(
        host.refresh(),
        buildDelivered([buildMachine("v-1"), buildContainer("c-1")]),
      );
      provider.store.visit.selection.set(["v-1", "c-1"]);
      host.complete(host.refresh(), buildDelivered([buildMachine("v-2")]));
      expect(
        provider.store.answer.state.get().rows.findRecord("v-1"),
      ).toBeUndefined();
      expect(host.readRecordType("v-1")).toBe("virtual-machine");
      expect(host.readRecordType("c-1")).toBe("container");
    });

    it("knows no type for a selection restored over rows it never saw", () => {
      const { provider, host } = createInstanceProvider();
      provider.store.visit.selection.set(["unseen"]);
      expect(host.readRecordType("unseen")).toBeNull();
    });

    it("forgets every remembered type on reset", () => {
      const { provider, host } = createInstanceProvider();
      host.complete(host.refresh(), buildDelivered([buildMachine("v-1")]));
      provider.store.visit.selection.set(["v-1"]);
      host.complete(host.refresh(), buildDelivered([]));
      expect(host.readRecordType("v-1")).toBe("virtual-machine");
      provider.store.reset();
      provider.store.visit.selection.set(["v-1"]);
      expect(host.readRecordType("v-1")).toBeNull();
    });
  });

  describe("createDataViewsProvider monomorphic collection", () => {
    // Nothing in the record-type work reaches a collection that declares no
    // discriminator: no row is read for a type, no memory is kept, and every
    // field applies to every row.
    it("declares no types, remembers nothing and applies every field", () => {
      const { provider, host } = createMachineProvider();
      expect(provider.collection.types).toBeNull();
      host.complete(host.refresh(), buildDelivered([{ id: "m-1" }]));
      provider.store.visit.selection.set(["m-1"]);
      expect(host.readRecordType("m-1")).toBeNull();
      expect(host.readApplicability("status", { id: "m-1" })).toBe("applies");
      expect(host.readApplicability("anything", { id: "m-1" })).toBe("applies");
    });

    it("leaves a scoped field applying to every row", () => {
      const scoped = createCollection({
        fields: [
          { field: "type", kind: "choices", options: ["container"] },
          { field: "secureboot", kind: "presence", appliesTo: ["container"] },
        ],
        identify: (row: Machine) => row.id,
      });
      const { source } = createManualSource<Machine>();
      const provider = createDataViewsProvider({ collection: scoped, source });
      // No discriminator: there is one record type, so a field scoped to it
      // has nothing to exclude and the scoping never fires.
      expect(scoped.types).toBeNull();
      expect(
        readProviderHost(provider).readApplicability("secureboot", {
          id: "m-1",
        }),
      ).toBe("applies");
    });

    it("never reads a row for a type", () => {
      // The discriminator is the only reason a provider reads a row for
      // anything but its identity. A record that answers to no read at all
      // still completes, so nothing here touches it.
      const { provider, host } = createMachineProvider();
      const record = new Proxy(
        // The record carries a key that looks like a discriminator, so a
        // provider that read one would reach the trap rather than an absent
        // key, which no read of any kind can be told from.
        { id: "m-1", type: "container" },
        {
          get(target, key) {
            if (key !== "id") {
              throw new Error(`read of ${String(key)} on a monomorphic row`);
            }
            return Reflect.get(target, key);
          },
        },
      );
      expect(host.complete(host.refresh(), buildDelivered([record]))).toBe(
        true,
      );
      expect(provider.store.answer.state.get().result.status).toBe("ready");
      provider.store.visit.selection.set(["m-1"]);
      expect(host.readRecordType("m-1")).toBeNull();
    });
  });
  describe("createDataViewsProvider navigation", () => {
    const query = {
      slice: { ...EMPTY_SLICE, filter: [STATUS_FAILED] },
      window: DEFAULT_WINDOW,
    };

    it("stands on a memory adapter without navigation, spelling no destination", () => {
      const { provider, host } = createMachineProvider();
      const release = provider.observe();
      host.setPredicate(STATUS_FAILED);
      expect(host.navigation.read().toString()).toBe(
        `status=failed&${DEFAULT_PARAMS}`,
      );
      expect(provider.store.query.spellHref(query)).toBeNull();
      release();
    });

    it("pushes each query move onto a memory stack that Back undoes", () => {
      const navigation = createMemoryNavigation();
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation,
      });
      const host = readProviderHost(provider);
      const release = provider.observe();
      host.setPredicate(STATUS_FAILED);
      provider.store.query.setSort([{ field: "cpu", direction: "asc" }]);
      expect(navigation.back()).toBe(true);
      expect(provider.store.query.state.get().slice.sort).toEqual([]);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        STATUS_FAILED,
      ]);
      expect(navigation.back()).toBe(true);
      expect(provider.store.query.state.get().slice.filter).toEqual([]);
      expect(navigation.forward()).toBe(true);
      expect(provider.store.query.state.get().slice.filter).toEqual([
        STATUS_FAILED,
      ]);
      release();
    });

    it("spells destinations only over an adapter with an href", () => {
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<Machine>({ capabilities: permissive })
          .source,
        navigation: createRequestNavigation({ url: "/machines?tab=overview" }),
      });
      expect(provider.store.query.spellHref(query)).toBe(
        `/machines?tab=overview&status=failed&${DEFAULT_PARAMS}`,
      );
    });
  });
});

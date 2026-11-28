/**
 * A reset removes your changes under the paths it names, in one commit that
 * replaces the adapter's entry. The query lands on `to`, or the initial
 * state; preferences land on what lies beneath your changes, at the target
 * in force once the query has landed; a bare reset also empties the
 * selection and ends the generation. `listChanges` names, without
 * committing, the paths a reset would change.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  createStandInPersistor,
  createStandInViewStore,
  declare,
  declareSort,
  flushPreferences,
  installFakeClock,
  observeUntilFinished,
  openIndexedDBTab,
  readId,
  waitForState,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createMemoryPersistor,
  type Persistor,
  type PreferenceResult,
  type PreferenceScope,
  type PresentationTarget,
} from "../../lib/presentation/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import type { SourceRefusal } from "../../lib/result/index.js";
import type { Source } from "../../lib/source/index.js";
import type { InitialState, ResetConfig } from "../../lib/store/index.js";
import { createSavedViews, type ViewStore } from "../../lib/views/index.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "cores", kind: "number" },
    { field: "name", kind: "text" },
  ],
});

const capabilities = declare({
  filter: { status: ["isAny"] },
  search: { fields: ["name"] },
  sort: declareSort(["cores"]),
});

const ROWS = [{ id: "m1" }, { id: "m2" }];

/** What the harness builds a provider over. */
type HarnessConfig = {
  readonly params?: string;
  readonly initialState?: InitialState;
  readonly persistor?: Persistor;
  readonly views?: ViewStore;
  readonly listRefusals?: Source["listRefusals"];
};

/** A provider over a source that answers at once, observed for the test. */
const harness = (config: HarnessConfig = {}) => {
  const recording = createRecordingNavigation({ params: config.params ?? "" });
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities,
      answer: answerWith(ROWS),
      ...(config.listRefusals === undefined
        ? {}
        : { listRefusals: config.listRefusals }),
    }).source,
    navigation: recording.navigation,
    ...(config.initialState === undefined
      ? {}
      : { initialState: config.initialState }),
    ...(config.persistor === undefined ? {} : { persistor: config.persistor }),
    ...(config.views === undefined
      ? {}
      : { views: createSavedViews(config.views) }),
  });
  observeUntilFinished(provider);
  return { ...recording, provider, store: provider.store };
};

/** A persistor that records each clear it is asked for. */
const recordClears = () => {
  const clears: (readonly [
    PresentationTarget,
    readonly PreferenceScope[] | undefined,
  ])[] = [];
  const persistor = createStandInPersistor({
    clearPresentation: async (target, scopes) => {
      clears.push([target, scopes]);
      return { status: "saved" };
    },
  });
  return { clears, persistor };
};

/** A deterministic generator: the same seed draws the same cases. */
const createDraw = (seed: number) => {
  let state = seed;
  return <T>(choices: readonly T[]): T => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    const choice = choices[state % choices.length];
    if (choice === undefined) {
      throw new Error("nothing to draw from");
    }
    return choice;
  };
};

const LOCATIONS = [
  "",
  "status=failed",
  "sort=cores__desc",
  "q=alder&status=running",
  "status=failed&page=2&size=25",
];

const KEYS = [
  "table.t.width.owner",
  "table.t.width.owner.name",
  "table.t.hidden",
  "table.u.order",
];

/** Each config a reset is called with, the bare one among them. */
const CONFIGS: readonly { readonly config?: ResetConfig }[] = [
  {},
  { config: { at: "query" } },
  { config: { at: ["query", "preferences.table.t"] } },
  { config: { at: "preferences" } },
  { config: { at: "preferences.table" } },
  { config: { at: "preferences.table.t" } },
  { config: { at: "preferences.table.t.width.owner" } },
  { config: { at: ["preferences.table.u", "preferences.table.t.hidden"] } },
  { config: { to: { query: "status=running" } } },
  { config: { at: "query", to: { query: "" } } },
];

describe("reset by path", () => {
  it("lists exactly what a reset on every path changes", () => {
    const draw = createDraw(7);
    for (let round = 0; round < 80; round += 1) {
      const { store } = harness({
        params: draw(LOCATIONS),
        initialState: { query: draw(["", "sort=cores__desc"]) },
      });
      for (const key of KEYS) {
        if (draw([true, false])) {
          store.preferences.arrange({ [key]: draw([60, ["cores"]]) });
        }
      }
      const { config } = draw(CONFIGS);
      const listed = store.listChanges(config);
      const changed = store.reset(config);
      // A bare reset ends the generation, so it always changes something.
      expect(changed).toBe(config === undefined || listed.length > 0);
      // Whatever it listed is done: nothing is left to change.
      expect(store.listChanges(config)).toEqual([]);
    }
  });

  it("resets one key and leaves a longer key it prefixes", () => {
    const { clears, persistor } = recordClears();
    const { store } = harness({ persistor });
    store.preferences.arrange({
      "table.t.width.owner": 120,
      "table.t.width.owner.name": 80,
    });
    expect(
      store.listChanges({ at: "preferences.table.t.width.owner" }),
    ).toEqual(["preferences.table.t.width.owner"]);
    expect(store.reset({ at: "preferences.table.t.width.owner" })).toBe(true);
    expect(store.preferences.state.get().own).toEqual({
      "table.t.width.owner.name": 80,
    });
    expect(clears).toEqual([["default", ["table.t.width.owner"]]]);
  });

  it("commits nothing for a to the source refuses", () => {
    const { store, writes } = harness({ params: "status=failed" });
    store.visit.selection.set(["m1"]);
    const query = store.query.state.get();
    const { generation } = store.answer.state.get();
    const written = writes.length;
    const config: ResetConfig = { to: { query: "status=bogus" } };
    expect(store.listChanges(config)).toEqual([]);
    expect(store.listResetRefusals(config)).toEqual([
      expect.objectContaining({ parameter: "status", field: "status" }),
    ]);
    expect(store.reset(config)).toBe(false);
    // Nothing reaches the refused clauses, so no Clear drops the live filter.
    expect(store.query.state.get()).toBe(query);
    expect(store.answer.state.get().generation).toBe(generation);
    expect([...store.visit.state.get().selection.ids]).toEqual(["m1"]);
    expect(writes).toHaveLength(written);
  });

  it("a to the source's own check refuses commits nothing", () => {
    const refusal: SourceRefusal = {
      part: "search",
      code: "unsupported-combination",
      field: null,
      operator: null,
      reason: "this index cannot search",
    };
    const { store, writes } = harness({
      params: "status=failed",
      listRefusals: (query) => (query.slice.search === null ? [] : [refusal]),
    });
    const query = store.query.state.get();
    const written = writes.length;
    const config: ResetConfig = { to: { query: "q=alder" } };
    expect(store.listChanges(config)).toEqual([]);
    expect(store.listResetRefusals(config)).toEqual([refusal]);
    expect(store.reset(config)).toBe(false);
    expect(store.query.state.get()).toBe(query);
    expect(writes).toHaveLength(written);
  });

  it("a refused to keeps the refusals the location stands on", () => {
    const { store } = harness({ params: "status=melted&q=alder" });
    const query = store.query.state.get();
    expect(query.refused).toEqual([
      expect.objectContaining({ parameter: "status" }),
    ]);
    const config: ResetConfig = { to: { query: "cores__gte=4" } };
    expect(store.reset(config)).toBe(false);
    expect(store.query.state.get()).toBe(query);
    expect(store.listResetRefusals(config)).toEqual([
      expect.objectContaining({ parameter: "cores__gte", field: "cores" }),
    ]);
  });

  it("lists no refusal for a reset that would run", () => {
    const { store } = harness({ params: "status=melted" });
    expect(store.listResetRefusals()).toEqual([]);
    expect(store.listResetRefusals({ to: { query: "q=alder" } })).toEqual([]);
    expect(store.listResetRefusals({ at: "preferences" })).toEqual([]);
  });

  it("opens the view a to names", async () => {
    const tab = openIndexedDBTab(new IDBFactory());
    await tab.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: {},
    });
    const { provider, store } = harness({ views: tab, persistor: tab });
    const views = provider.views;
    if (views === null) {
      throw new Error("the provider keeps views");
    }
    await waitForState(
      views.state.subscribe,
      () => views.state.get().listing.status === "ready",
      "the views listed",
    );
    expect(store.reset({ to: { query: "view=a&status=failed" } })).toBe(true);
    expect(store.query.state.get().view).toBe("a");
    await waitForState(
      views.state.subscribe,
      () => views.state.get().current?.id === "a",
      "the view opened",
    );
    expect(views.state.get().modified).toBe(false);
  });

  it("replaces history as it leaves a deleted view", async () => {
    const tab = openIndexedDBTab(new IDBFactory());
    const { provider, store, writes, back } = harness({
      params: "status=running",
      views: tab,
      persistor: tab,
    });
    const views = provider.views;
    if (views === null) {
      throw new Error("the provider keeps views");
    }
    await waitForState(
      views.state.subscribe,
      () => views.state.get().listing.status === "ready",
      "the views listed",
    );
    store.query.setSort([{ field: "cores", direction: "desc" }]);
    const written = writes.length;
    // The view the reset names was deleted: the session leaves it, and the
    // query it landed on stays.
    expect(store.reset({ to: { query: "view=gone&status=failed" } })).toBe(
      true,
    );
    await waitForState(
      store.query.state.subscribe,
      () => store.query.state.get().view === null,
      "the deleted view left",
    );
    const after = writes.slice(written);
    expect(after.length).toBeGreaterThan(0);
    expect(after.every(([, history]) => history === "replace")).toBe(true);
    expect(store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    // Neither the reset nor the leaving took a step: Back leaves the sort.
    expect(back()).toBe(true);
    expect(store.query.state.get().slice).toMatchObject({
      filter: [{ field: "status", operator: "isAny", operands: ["running"] }],
      sort: [],
    });
  });

  it("resets table settings under a view to the view as saved", async () => {
    const tab = openIndexedDBTab(new IDBFactory());
    await tab.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: { "table.t.hidden": ["cores"] },
    });
    const { store } = harness({
      params: "view=a&status=failed",
      views: tab,
      persistor: tab,
    });
    await waitForState(
      store.preferences.state.subscribe,
      () =>
        store.preferences.state.get().presentation["table.t.hidden"] !==
        undefined,
      "the view's arrangement drawn",
    );
    store.preferences.arrange({
      "table.t.hidden": ["name"],
      "table.t.width.name": 90,
    });
    expect(store.reset({ at: "preferences.table.t" })).toBe(true);
    expect(store.preferences.state.get()).toMatchObject({
      presentation: { "table.t.hidden": ["cores"] },
      own: {},
    });
    expect(store.query.state.get().view).toBe("a");
  });

  it("starts over, emptying the selection and ending the generation", () => {
    const { store } = harness({
      params: "status=failed",
      initialState: { query: "sort=cores__desc" },
    });
    store.visit.selection.set(["m1"]);
    store.preferences.arrange({ "table.t.hidden": ["name"] });
    const { generation } = store.answer.state.get();
    expect(store.listChanges()).toEqual(["query", "preferences"]);
    expect(store.reset()).toBe(true);
    expect(store.visit.state.get().selection.ids.size).toBe(0);
    expect(store.answer.state.get().generation).toBe(generation + 1);
    expect(store.query.state.get().slice).toMatchObject({
      filter: [],
      sort: [{ field: "cores", direction: "desc" }],
    });
    expect(store.preferences.state.get().own).toEqual({});
  });

  it("still resets after a failed persistor read", async () => {
    const { store } = harness({
      persistor: createStandInPersistor({
        readPresentation: () => Promise.reject(new Error("storage is gone")),
      }),
    });
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason !== null,
      "the failed read reported",
    );
    store.preferences.arrange({ "table.t.hidden": ["name"] });
    expect(store.listChanges({ at: "preferences.table.t" })).toEqual([
      "preferences.table.t",
    ]);
    expect(store.reset({ at: "preferences.table.t" })).toBe(true);
    expect(store.preferences.state.get().own).toEqual({});
  });

  it("clears what the persistor holds for a view no read has settled", async () => {
    const tab = openIndexedDBTab(new IDBFactory());
    await tab.create({ id: "b", name: "Running", query: "", presentation: {} });
    await tab.patchPresentation({ view: "b" }, { "table.t.hidden": ["name"] });
    const { provider, store } = harness({ views: tab, persistor: tab });
    const views = provider.views;
    if (views === null) {
      throw new Error("the provider keeps views");
    }
    await waitForState(
      views.state.subscribe,
      () => views.state.get().listing.status === "ready",
      "the views listed",
    );
    store.reset({ at: ["query", "preferences"], to: { query: "view=b" } });
    await waitForState(
      views.state.subscribe,
      () => views.state.get().current?.id === "b",
      "the view opened",
    );
    expect(await tab.readPresentation({ view: "b" })).toEqual({});
    expect(store.preferences.state.get().own).toEqual({});
  });

  it("reports a failed clear of a view no read has settled, and retries it", async () => {
    const tab = openIndexedDBTab(new IDBFactory());
    await tab.create({ id: "b", name: "Running", query: "", presentation: {} });
    await tab.patchPresentation({ view: "b" }, { "table.t.hidden": ["name"] });
    const refused = Promise.withResolvers<PreferenceResult>();
    let clears = 0;
    const persistor: Persistor = {
      ...tab,
      clearPresentation: (target, scopes) => {
        clears += 1;
        return clears === 1
          ? refused.promise
          : tab.clearPresentation(target, scopes);
      },
    };
    const { provider, store } = harness({ views: tab, persistor });
    const views = provider.views;
    if (views === null) {
      throw new Error("the provider keeps views");
    }
    await waitForState(
      views.state.subscribe,
      () => views.state.get().listing.status === "ready",
      "the views listed",
    );
    store.reset({ at: ["query", "preferences"], to: { query: "view=b" } });
    refused.reject(new Error("storage is read-only"));
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason !== null,
      "the failed clear reported",
    );
    store.preferences.refresh();
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason === null,
      "the clear retried",
    );
    expect(clears).toBe(2);
    expect(await tab.readPresentation({ view: "b" })).toEqual({});
    expect(store.preferences.state.get().own).toEqual({});
  });

  it("clears what the persistor holds after a failed read", async () => {
    const held = createMemoryPersistor();
    await held.patchPresentation("default", { "table.t.hidden": ["name"] });
    let failing = true;
    const persistor: Persistor = {
      ...held,
      readPresentation: (target) =>
        failing
          ? Promise.reject(new Error("storage is gone"))
          : held.readPresentation(target),
    };
    const { store } = harness({ persistor });
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason !== null,
      "the failed read reported",
    );
    failing = false;
    store.reset({ at: "preferences.table.t" });
    store.preferences.refresh();
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason === null,
      "the read settled",
    );
    expect(store.preferences.state.get().presentation).toEqual({});
    expect(await held.readPresentation("default")).toEqual({});
  });

  it("writes the adapter once, replacing, for every reset", () => {
    const { store, writes } = harness({ params: "status=failed" });
    const configs: readonly (ResetConfig | undefined)[] = [
      undefined,
      { at: "query" },
      { to: { query: "q=alder" } },
      { at: ["query", "preferences"], to: {} },
    ];
    for (const config of configs) {
      store.query.setSort([{ field: "cores", direction: "asc" }]);
      const written = writes.length;
      expect(store.reset(config)).toBe(true);
      expect(writes.slice(written)).toEqual([[expect.any(String), "replace"]]);
    }
    // A reset of preferences alone never writes the adapter.
    store.preferences.arrange({ "table.t.hidden": ["name"] });
    const written = writes.length;
    expect(store.reset({ at: "preferences" })).toBe(true);
    expect(writes).toHaveLength(written);
  });

  it("sends the persistor one clear per reset", () => {
    const { clears, persistor } = recordClears();
    const { store } = harness({ persistor });
    store.preferences.arrange({
      "table.t.hidden": ["name"],
      "table.u.order": ["cores"],
    });
    expect(store.reset({ at: "preferences.table" })).toBe(true);
    expect(clears).toEqual([["default", ["table"]]]);
    store.preferences.arrange({ "table.t.hidden": ["name"] });
    expect(store.reset()).toBe(true);
    // Two paths, two tables: one clear carries both scopes.
    store.preferences.arrange({
      "table.t.hidden": ["name"],
      "table.u.order": ["cores"],
    });
    expect(
      store.reset({
        at: ["preferences.table.u", "preferences.table.t.hidden"],
      }),
    ).toBe(true);
    expect(clears).toEqual([
      ["default", ["table"]],
      ["default", undefined],
      ["default", ["table.u", "table.t.hidden"]],
    ]);
  });

  it.fails("counts a link's arrangement as a change before anything observes", () => {
    const recording = createRecordingNavigation({
      params: "table.t.hidden=status",
    });
    const { store } = createDataViewsProvider({
      collection: machines,
      source: createManualSource({ capabilities }).source,
      navigation: recording.navigation,
    });
    expect(store.listChanges({ at: "preferences.table.t" })).toEqual([
      "preferences.table.t",
    ]);
    expect(store.listChanges({ at: "preferences.table.u" })).toEqual([]);
    expect(store.reset({ at: "preferences.table.t" })).toBe(true);
    expect(store.preferences.state.get().presentation).toEqual({});
    expect(store.listChanges({ at: "preferences.table.t" })).toEqual([]);
  });

  it.fails("clears the linked view's arrangement before anything observes", () => {
    const recording = createRecordingNavigation({
      params: "view=a&table.t.hidden=status",
    });
    const { store } = createDataViewsProvider({
      collection: machines,
      source: createManualSource({ capabilities }).source,
      navigation: recording.navigation,
      views: createSavedViews(createStandInViewStore()),
    });
    const config: ResetConfig = {
      at: ["query", "preferences.table.t"],
      to: { query: "view=a" },
    };
    expect(store.listChanges(config)).toEqual(["preferences.table.t"]);
    expect(store.reset(config)).toBe(true);
    expect(store.preferences.state.get().presentation).toEqual({});
  });

  it("knows the query's changes on the server's first frame", () => {
    const recording = createRecordingNavigation({ params: "status=failed" });
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({ capabilities }).source,
      navigation: recording.navigation,
    });
    // Nothing observes: no read of the persistor, no request.
    expect(provider.store.listChanges()).toEqual(["query"]);
    expect(provider.store.listChanges({ at: "preferences" })).toEqual([]);
  });

  it("lists a to's decode refusals as the issues they are", () => {
    const { store } = harness();
    expect(
      store.listResetRefusals({ to: { query: "status=bogus&page=abc" } }),
    ).toEqual([
      expect.objectContaining({
        parameter: "status",
        field: "status",
        code: "invalid",
      }),
      expect.objectContaining({ parameter: "page", code: "malformed" }),
    ]);
  });

  it("keeps a change made after a failed clear through a read and the retry", async () => {
    installFakeClock();
    const held = createMemoryPersistor();
    const patchPresentation = vi.fn(held.patchPresentation);
    let failing = true;
    let notifyChange = (): void => {};
    const { store } = harness({
      persistor: {
        ...held,
        patchPresentation,
        clearPresentation: (target, scopes) =>
          failing
            ? Promise.reject(new Error("storage is read-only"))
            : held.clearPresentation(target, scopes),
        subscribe: (listener) => {
          notifyChange = listener;
          return () => {};
        },
      },
    });
    store.preferences.arrange({ "table.t.width.name": 90 });
    expect(store.reset({ at: "preferences.table.t" })).toBe(true);
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason !== null,
      "the failed clear reported",
    );
    store.preferences.arrange({ "table.t.hidden": ["cores"] });
    await flushPreferences(patchPresentation);
    // Another tab's change, heard once the viewer's write has landed.
    await held.patchPresentation("default", { "table.u.order": ["name"] });
    notifyChange();
    await waitForState(
      store.preferences.state.subscribe,
      () => "table.u.order" in store.preferences.state.get().own,
      "the read settled",
    );
    const arranged = {
      "table.t.hidden": ["cores"],
      "table.u.order": ["name"],
    };
    expect(store.preferences.state.get().own).toEqual(arranged);
    failing = false;
    store.preferences.refresh();
    await flushPreferences(patchPresentation);
    expect(store.preferences.state.get()).toMatchObject({
      own: arranged,
      presentationReason: null,
    });
    expect(await held.readPresentation("default")).toEqual(arranged);
  });

  it("retries a target's failed clears as one, reported if it fails", async () => {
    const clears: (readonly PreferenceScope[] | undefined)[] = [];
    const persistor = createStandInPersistor({
      clearPresentation: async (_target, scopes) => {
        clears.push(scopes);
        // A retry of table.u alone would land; anything else is refused.
        if (clears.length > 2 && scopes?.join() === "table.u") {
          return { status: "saved" };
        }
        throw new Error(`clear ${clears.length} refused`);
      },
    });
    const { store } = harness({ persistor });
    store.preferences.arrange({
      "table.t.hidden": ["name"],
      "table.u.order": ["cores"],
    });
    store.reset({ at: "preferences.table.t" });
    store.reset({ at: "preferences.table.u" });
    await waitForState(
      store.preferences.state.subscribe,
      () =>
        store.preferences.state.get().presentationReason === "clear 2 refused",
      "both clears refused",
    );
    store.preferences.refresh();
    expect(clears.slice(2)).toEqual([["table.t", "table.u"]]);
    await waitForState(
      store.preferences.state.subscribe,
      () =>
        store.preferences.state.get().presentationReason === "clear 3 refused",
      "the retry refused",
    );
  });

  it("reports a retried clear until it lands", async () => {
    const retried = Promise.withResolvers<PreferenceResult>();
    let clears = 0;
    const persistor = createStandInPersistor({
      clearPresentation: () => {
        clears += 1;
        return clears === 1
          ? Promise.reject(new Error("storage is read-only"))
          : retried.promise;
      },
    });
    const { store } = harness({ persistor });
    // No key is held, so only the clear itself can be reported.
    store.reset({ at: "preferences.table.t" });
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason !== null,
      "the failed clear reported",
    );
    store.preferences.refresh();
    // Any publish while the retry is out still reports the failure.
    store.preferences.arrange({ "table.u.order": ["cores"] });
    expect(store.preferences.state.get().presentationReason).toBe(
      "storage is read-only",
    );
    retried.resolve({ status: "saved" });
    await waitForState(
      store.preferences.state.subscribe,
      () => store.preferences.state.get().presentationReason === null,
      "the retry landed",
    );
  });

  it("keeps a reset nothing heard over an old link's arrangement", () => {
    const recording = createRecordingNavigation({ params: "status=failed" });
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({ capabilities, answer: answerWith(ROWS) })
        .source,
      navigation: recording.navigation,
    });
    provider.observe()();
    recording.move("status=failed&table.t.hidden=name");
    expect(provider.store.reset({ at: ["query", "preferences"] })).toBe(true);
    const release = provider.observe();
    expect(provider.store.preferences.state.get().own).toEqual({});
    expect(recording.navigation.read().toString()).not.toContain("table.t");
    release();
  });
});

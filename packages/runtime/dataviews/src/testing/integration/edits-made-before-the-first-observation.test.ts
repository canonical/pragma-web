/**
 * An edit made before anything observes the provider, such as a box ticked
 * while the page hydrates, does what it does later: the first observation
 * writes it over the location it was made from, as a step of its own where
 * its mode says so. A location that moved meanwhile is the reader's later
 * word, and wins; so does an address the browser has yet to catch up with.
 */

import { describe, expect, it, vi } from "vitest";
import {
  createManualSource,
  createRecordingNavigation,
  createStandInPersistor,
  createStandInViewStore,
  declare,
  declareSort,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import type { Persistor } from "../../lib/presentation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";
import { createSavedViews } from "../../lib/views/index.js";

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

/** A provider nobody observes yet, over a location. */
const build = (
  params: string,
  config: {
    readonly persistor?: Persistor;
    readonly query?: string;
    readonly keepsViews?: boolean;
  } = {},
) => {
  const recording = createRecordingNavigation({ params });
  const { source, calls } = createManualSource({ capabilities });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation: recording.navigation,
    ...(config.persistor === undefined ? {} : { persistor: config.persistor }),
    ...(config.query === undefined
      ? {}
      : { initialState: { query: config.query } }),
    ...(config.keepsViews === true
      ? { views: createSavedViews(createStandInViewStore()) }
      : {}),
  });
  /** The search and the statuses the store stands on. */
  const readQuery = () => {
    const { slice } = provider.store.query.state.get();
    return [slice.search, ...slice.filter.flatMap(({ operands }) => operands)];
  };
  const filterBy = (status: string) =>
    provider.store.query.setPredicate({
      field: "status",
      operator: "isAny",
      operands: [status],
    });
  return { ...recording, calls, filterBy, provider, readQuery };
};

describe("edits made before the first observation", () => {
  it("steps for a filter, and Back returns to the location the reader came with", () => {
    const { back, calls, filterBy, provider, readQuery, writes } =
      build("q=web");
    filterBy("failed");
    observeUntilFinished(provider);
    expect(readQuery()).toEqual(["web", "failed"]);
    expect(writes).toEqual([
      ["q=web&page=1&size=50", "replace"],
      ["status=failed&q=web&page=1&size=50", "push"],
    ]);
    // Only the edited query was ever asked for.
    expect(calls).toHaveLength(1);
    back();
    expect(readQuery()).toEqual(["web"]);
  });

  it("steps from the initial state's query where the location carries none", () => {
    const { back, filterBy, provider, readQuery, writes } = build("lang=en", {
      query: "q=web",
    });
    filterBy("failed");
    observeUntilFinished(provider);
    expect(writes).toEqual([
      ["lang=en&q=web&page=1&size=50", "replace"],
      ["lang=en&status=failed&q=web&page=1&size=50", "push"],
    ]);
    back();
    expect(readQuery()).toEqual(["web"]);
  });

  it("replaces for a typed search, as a later one does", () => {
    const { back, provider, readQuery, writes } = build("q=web");
    provider.store.query.setSearch("db");
    observeUntilFinished(provider);
    expect(readQuery()).toEqual(["db"]);
    expect(writes).toEqual([["q=db&page=1&size=50", "replace"]]);
    expect(back()).toBe(false);
  });

  it("makes one step of several edits, a search among them", () => {
    const { back, filterBy, provider, readQuery, writes } = build("q=web");
    filterBy("failed");
    provider.store.query.setSort([{ field: "cores", direction: "desc" }]);
    provider.store.query.setSearch("db");
    observeUntilFinished(provider);
    expect(writes.map(([, history]) => history)).toEqual(["replace", "push"]);
    expect(readQuery()).toEqual(["db", "failed"]);
    back();
    expect(readQuery()).toEqual(["web"]);
  });

  it("leaves the location its own where the edits came back to it", () => {
    const { provider, readQuery, writes } = build("q=web&page=1&size=50");
    provider.store.query.setSearch("db");
    provider.store.query.setSearch("web");
    observeUntilFinished(provider);
    expect(readQuery()).toEqual(["web"]);
    expect(writes).toEqual([]);
  });

  it("gives way to a location that moved since", () => {
    const { filterBy, move, provider, readQuery, writes } = build("q=web");
    filterBy("failed");
    move("q=db&page=1&size=50");
    observeUntilFinished(provider);
    expect(readQuery()).toEqual(["db"]);
    expect(writes).toEqual([]);
  });

  it("gives way to a location that opened another view since", () => {
    const { filterBy, move, provider } = build("q=web", { keepsViews: true });
    filterBy("failed");
    move("q=web&view=v1");
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    expect(readProviderHost(provider).view.get()).toBe("v1");
  });

  it.each(["q=web", "q=web&page=1&size=50"])(
    "gives way to an address, %s, that takes no write until the browser caught up with it",
    (address) => {
      const recording = createRecordingNavigation({ params: address });
      let behind = true;
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource({ capabilities }).source,
        navigation: {
          ...recording.navigation,
          navigate(params, options) {
            if (!behind) {
              recording.navigation.navigate(params, options);
            }
          },
        },
      });
      provider.store.query.setSort([{ field: "cores", direction: "desc" }]);
      observeUntilFinished(provider);
      behind = false;
      recording.move(address);
      const { slice } = provider.store.query.state.get();
      expect([slice.search, slice.sort]).toEqual(["web", []]);
      expect(recording.navigation.read().toString()).toBe(
        "q=web&page=1&size=50",
      );
      expect(recording.back()).toBe(false);
    },
  );

  it("steps for an edit that drops a refused filter, and Back withholds again", () => {
    const { back, calls, provider, writes } = build("status=melted&q=web");
    provider.store.query.clear(["filter"]);
    observeUntilFinished(provider);
    expect(writes).toEqual([["q=web&page=1&size=50", "push"]]);
    expect(provider.store.query.state.get().refused).toEqual([]);
    expect(calls).toHaveLength(1);
    back();
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["status"]);
  });

  it("moves a link's arrangement into the preferences all the same", async () => {
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>(
      async () => ({ status: "saved" }),
    );
    const { filterBy, provider, writes } = build("q=web&table.t.hidden=cores", {
      persistor: createStandInPersistor({ patchPresentation }),
    });
    filterBy("failed");
    observeUntilFinished(provider);
    expect(writes.at(-1)).toEqual([
      "status=failed&q=web&page=1&size=50",
      "push",
    ]);
    expect(
      provider.store.preferences.state.get().presentation["table.t.hidden"],
    ).toEqual(["cores"]);
  });

  it("writes them once the location takes a write, after one it threw on", () => {
    const recording = createRecordingNavigation({ params: "q=web" });
    let refusing = true;
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({ capabilities }).source,
      navigation: {
        ...recording.navigation,
        navigate(params, options) {
          if (refusing) {
            throw new Error("the location is busy");
          }
          recording.navigation.navigate(params, options);
        },
      },
    });
    provider.store.query.setSort([{ field: "cores", direction: "desc" }]);
    expect(() => provider.observe()).toThrow("the location is busy");
    refusing = false;
    observeUntilFinished(provider);
    expect(recording.writes.map(([, history]) => history)).toEqual([
      "replace",
      "push",
    ]);
  });

  it("is the first observation's alone: edits made between two are the location's to settle", () => {
    const { filterBy, provider, readQuery } = build("q=web");
    provider.observe()();
    filterBy("failed");
    observeUntilFinished(provider);
    expect(readQuery()).toEqual(["web"]);
  });
});

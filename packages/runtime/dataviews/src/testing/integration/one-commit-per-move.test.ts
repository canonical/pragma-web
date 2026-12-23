/**
 * Every move commits once: one command makes at most one new value of the
 * store, and every channel that changed is readable before any listener of
 * any group hears of it. A listener of one group that reads another sees
 * the same commit, never a torn state, and a write that changes nothing, or
 * that the source refuses, commits nothing and navigates nowhere.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  declareSort,
  observeUntilFinished,
  openIndexedDBTab,
  readId,
  waitForState,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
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

const ROWS = [{ id: "m1" }, { id: "m2" }];

/** A provider over a source that answers at once, standing on `params`. */
const harness = (params: string) => {
  const recording = createRecordingNavigation({ params });
  const views = openIndexedDBTab(new IDBFactory());
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({ capabilities, answer: answerWith(ROWS) })
      .source,
    navigation: recording.navigation,
    views: createSavedViews(views),
  });
  const { store } = provider;
  /** How many times each group's channel notified, since `count` began. */
  const count = () => {
    const heard = { query: 0, preferences: 0, selection: 0, result: 0 };
    store.query.state.subscribe(() => {
      heard.query += 1;
    });
    store.preferences.state.subscribe(() => {
      heard.preferences += 1;
    });
    store.selection.state.subscribe(() => {
      heard.selection += 1;
    });
    store.result.state.subscribe(() => {
      heard.result += 1;
    });
    return heard;
  };
  return { ...recording, views, provider, store, count };
};

describe("one commit per move", () => {
  it("a move that touches every group notifies each channel once", async () => {
    const { views, provider, store, count } = harness(
      "view=a&status=failed&page=1&size=50",
    );
    await views.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: { "table.t.hidden": ["cores"] },
    });
    observeUntilFinished(provider);
    await waitForState(
      store.preferences.state.subscribe,
      () =>
        store.preferences.state.get().presentation["table.t.hidden"] !==
        undefined,
      "the view's arrangement drawn",
    );
    store.selection.set(["m1"]);
    const heard = count();
    // The view goes, the selection empties, the query starts over and the
    // answer begins its next generation: one move over every group.
    provider.store.reset();
    expect(heard).toEqual({
      query: 1,
      preferences: 1,
      selection: 1,
      result: 1,
    });
    expect(store.query.state.get().view).toBeNull();
    expect(store.selection.state.get().ids.size).toBe(0);
    expect(store.preferences.state.get().presentation).toEqual({});
  });

  it("a listener of one group reads the other groups at the same commit", () => {
    const { provider, store } = harness("");
    observeUntilFinished(provider);
    store.selection.set(["m1"]);
    const searched: string[] = [];
    const stopAnswer = store.result.state.subscribe(() => {
      searched.push(store.query.state.get().slice.search ?? "");
    });
    store.query.setSearch("alder");
    stopAnswer();
    expect(searched).toEqual(["alder"]);

    // The selection empties in the move that ends the generation: its
    // listener reads the new generation, never the one it ended.
    const before = store.result.state.get().generation;
    const generations: number[] = [];
    store.selection.state.subscribe(() => {
      generations.push(store.result.state.get().generation);
    });
    provider.store.reset();
    expect(generations).toEqual([before + 1]);
  });

  it("a refused query write commits and navigates nothing", () => {
    const { provider, store, writes, count } = harness("status=failed");
    observeUntilFinished(provider);
    const written = writes.length;
    const heard = count();
    expect(
      store.query.setSort([{ field: "name", direction: "asc" }]),
    ).not.toEqual([]);
    expect(heard).toEqual({
      query: 0,
      preferences: 0,
      selection: 0,
      result: 0,
    });
    expect(writes).toHaveLength(written);
  });

  it("clearing filters keeps sort and view and back restores them", async () => {
    const { views, provider, store, back } = harness(
      "view=a&status=failed&sort=cores__desc&page=1&size=50",
    );
    await views.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: {},
    });
    observeUntilFinished(provider);
    const sort = store.query.state.get().slice.sort;
    expect(store.query.clear(["filter"])).toEqual([]);
    expect(store.query.state.get()).toMatchObject({
      slice: { filter: [], sort },
      view: "a",
    });
    expect(back()).toBe(true);
    expect(store.query.state.get()).toMatchObject({
      slice: {
        filter: [{ field: "status", operator: "isAny", operands: ["failed"] }],
        sort,
      },
      view: "a",
    });
  });

  it("a filter edit through the host notifies each channel once", () => {
    const { provider, store, count } = harness("");
    observeUntilFinished(provider);
    const host = readProviderHost(provider);
    const heard = count();
    expect(
      host.setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      }),
    ).toEqual([]);
    expect(heard).toEqual({
      query: 1,
      preferences: 0,
      selection: 0,
      result: 1,
    });
    expect(store.result.state.get().outcome.status).toBe("ready");
  });

  it("clearing a refused clause through the host notifies each channel once", () => {
    const { provider, store, count } = harness("status=melted&q=alder");
    observeUntilFinished(provider);
    const heard = count();
    readProviderHost(provider).clearRefused("status");
    expect(heard.query).toBe(1);
    expect(heard.result).toBe(1);
    expect(store.query.state.get().refused).toEqual([]);
  });

  it("a revert notifies each channel once", async () => {
    const { views, provider, store, count } = harness(
      "view=a&status=failed&sort=name__asc",
    );
    await views.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: {},
    });
    observeUntilFinished(provider);
    const session = provider.views;
    if (session === null) {
      throw new Error("the provider keeps views");
    }
    await waitForState(
      session.state.subscribe,
      () => session.state.get().current?.id === "a",
      "the view opened",
    );
    store.query.setSearch("alder");
    expect(session.state.get().modified).toBe(true);
    const heard = count();
    expect(session.revert()).toBe(true);
    expect(heard.query).toBe(1);
    expect(heard.result).toBe(1);
    expect(store.query.state.get().slice.search).toBeNull();
  });

  it("clear with nothing to clear commits nothing", () => {
    const { provider, store, writes, count } = harness("sort=cores__desc");
    observeUntilFinished(provider);
    const written = writes.length;
    const heard = count();
    expect(store.query.clear(["filter", "search"])).toEqual([]);
    expect(heard).toEqual({
      query: 0,
      preferences: 0,
      selection: 0,
      result: 0,
    });
    expect(writes).toHaveLength(written);
  });
});

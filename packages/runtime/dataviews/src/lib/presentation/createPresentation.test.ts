import { IDBFactory } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createDeferred,
  createStandInPersistor,
  type Deferred,
  flushPreferences,
  installFakeClock,
  observeUntilFinished,
  openIndexedDBTab,
  type ScriptedPresentation as Scripted,
  settleCalls,
  waitForState,
} from "../../../testing/index.js";
import { WRITE_DEADLINE, WRITE_DELAY } from "./constants.js";
import createMemoryPersistor from "./createMemoryPersistor.js";
import createPresentation from "./createPresentation.js";
import type {
  OwnedPresentation,
  Persistor,
  PreferenceResult,
  PreferencesState,
} from "./types.js";

/**
 * The presentation over the IndexedDB store on `fake-indexeddb` — real
 * transactions, and two stores on one factory are two tabs — over a
 * stand-in store that rejects, answers late or reports a missing view on
 * cue, and over no store at all, where the same record runs in memory.
 */

afterEach(() => {
  vi.restoreAllMocks();
});

const readArrangement = (presentation: OwnedPresentation) =>
  presentation.state.get().presentation;

describe("createPresentation", () => {
  it("reads nothing until observed, so a server render stays at the declared arrangement", () => {
    const readPresentation = vi.fn(async () => ({}));
    const subscribe = vi.fn(() => () => {});
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation, subscribe }),
    });
    expect(presentation.state.get()).toEqual({
      presentation: {},
      own: {},
      presentationReason: null,
    });
    expect(readPresentation).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("draws the preferences handed over until the store's first read replaces them", async () => {
    const read = createDeferred<Record<string, number>>();
    const readPresentation = vi.fn(() => read.promise);
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>();
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation, patchPresentation }),
      preferences: { "table.t.width.name": 120, "table.t.width.cpu": 80 },
    });
    expect(presentation.state.get()).toEqual({
      presentation: { "table.t.width.name": 120, "table.t.width.cpu": 80 },
      own: { "table.t.width.name": 120, "table.t.width.cpu": 80 },
      presentationReason: null,
    });
    observeUntilFinished(presentation);
    expect(readArrangement(presentation)).toHaveProperty([
      "table.t.width.name",
    ]);
    read.resolve({ "table.t.width.name": 200 });
    await settleCalls(readPresentation);
    expect(readArrangement(presentation)).toEqual({
      "table.t.width.name": 200,
    });
    // They were the store's to begin with: never written back to it.
    expect(patchPresentation).not.toHaveBeenCalled();
  });

  it("starts the session's own store with the preferences handed over, for a clear to remove", async () => {
    installFakeClock();
    const presentation = createPresentation({
      preferences: { "table.t.width.name": 120 },
    });
    observeUntilFinished(presentation);
    await vi.runAllTimersAsync();
    expect(readArrangement(presentation)).toEqual({
      "table.t.width.name": 120,
    });
    expect(presentation.clear(undefined)).toBe(true);
    await vi.runAllTimersAsync();
    expect(readArrangement(presentation)).toEqual({});
  });

  it("gives the preferences handed over to the view it opens on, beneath a followed link", async () => {
    installFakeClock();
    const presentation = createPresentation({
      opening: "v1",
      preferences: { "table.t.hidden": ["cpu"], "table.t.width.name": 120 },
      linked: { view: "v1", presentation: { "table.t.hidden": ["name"] } },
    });
    expect(readArrangement(presentation)).toEqual({
      "table.t.hidden": ["name"],
      "table.t.width.name": 120,
    });
    observeUntilFinished(presentation);
    presentation.show(null);
    // The view's alone, before the defaults are read as after.
    expect(readArrangement(presentation)).toEqual({});
    await vi.runAllTimersAsync();
    expect(readArrangement(presentation)).toEqual({});
  });

  it("publishes nothing for a change that moves nothing, and once for the view's own layer shown", () => {
    const presentation = createPresentation();
    let published = 0;
    presentation.state.subscribe(() => {
      published += 1;
    });
    // A change answers whether it moved anything.
    expect(presentation.arrange({ "table.t.width": 120 })).toBe(true);
    expect(presentation.arrange({ "table.t.width": 120 })).toBe(false);
    const view = { id: "v1", presentation: { "table.t.width": 120 } };
    presentation.show(view);
    presentation.show(view);
    // The arrangement in force is the same; the viewer's own layer is now the
    // view's, which holds nothing yet.
    expect(published).toBe(2);
    expect(presentation.state.get().own).toEqual({});
  });

  it("hands its state out read-only at runtime", () => {
    const { state } = createPresentation();
    expect(Object.isFrozen(state)).toBe(true);
    expect(state).not.toHaveProperty("set");
  });

  it("layers the view's saved presentation and the viewer's changes to it, or the default arrangement with none open", async () => {
    installFakeClock();
    const store = openIndexedDBTab(new IDBFactory());
    await store.create({
      id: "v1",
      name: "Wide",
      query: "",
      presentation: {},
    });
    await store.patchPresentation("default", {
      "table.t.density": "dense",
      "table.t.width": 100,
    });
    await store.patchPresentation(
      { view: "v1" },
      { "table.t.order": ["owner"] },
    );
    const presentation = createPresentation({ store });
    observeUntilFinished(presentation);
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({
        "table.t.density": "dense",
        "table.t.width": 100,
      });
    });
    presentation.show({
      id: "v1",
      presentation: { "table.t.width": 200, "table.t.order": ["name"] },
    });
    // The saved presentation applies at once; the view's own preferences
    // follow once read. The default arrangement stays beneath no view.
    expect(readArrangement(presentation)).toEqual({
      "table.t.width": 200,
      "table.t.order": ["name"],
    });
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({
        "table.t.width": 200,
        "table.t.order": ["owner"],
      });
    });
    presentation.show(null);
    expect(readArrangement(presentation)).toEqual({
      "table.t.density": "dense",
      "table.t.width": 100,
    });
  });

  it("opens on a view without drawing the stored default, before or after it is read", async () => {
    const readPresentation = vi.fn<Persistor["readPresentation"]>(
      async (target) =>
        target === "default"
          ? { "table.t.width.name": 240 }
          : { "table.t.width.cpu": 60 },
    );
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
      opening: "v1",
    });
    const drawn = [readArrangement(presentation)];
    presentation.state.subscribe(() => {
      drawn.push(readArrangement(presentation));
    });
    observeUntilFinished(presentation);
    await settleCalls(readPresentation);
    expect(readPresentation).toHaveBeenCalledWith("default");
    for (const arrangement of drawn) {
      expect(arrangement).not.toHaveProperty(["table.t.width.name"]);
    }
    expect(readArrangement(presentation)).toEqual({ "table.t.width.cpu": 60 });
  });

  it("draws an open view as saved under the viewer's changes, without the default arrangement", async () => {
    const defaults = {
      "table.t.width.name": 240,
      "table.t.hidden": ["cpu"],
    };
    const store = createMemoryPersistor();
    await store.patchPresentation("default", defaults);
    const presentation = createPresentation({ store });
    observeUntilFinished(presentation);
    await waitForState(
      presentation.state.subscribe,
      () => readArrangement(presentation)["table.t.width.name"] === 240,
      "the default arrangement read",
    );
    presentation.show({
      id: "v1",
      presentation: { "table.t.order": ["owner", "name"] },
    });
    presentation.arrange({ "table.t.width.owner": 90 });
    expect(readArrangement(presentation)).toEqual({
      "table.t.order": ["owner", "name"],
      "table.t.width.owner": 90,
    });
    presentation.show(null);
    expect(readArrangement(presentation)).toEqual(defaults);
  });

  it("keeps the same view's own changes when the view is revised, and shows another view's own", async () => {
    const readPresentation = vi.fn(async () => ({}));
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    observeUntilFinished(presentation);
    presentation.show({ id: "v1", presentation: {} });
    presentation.arrange({ "table.t.width": 150 });
    presentation.show({
      id: "v1",
      presentation: { "table.t.density": "dense" },
    });
    expect(readArrangement(presentation)).toEqual({
      "table.t.density": "dense",
      "table.t.width": 150,
    });
    // Observing read the default; showing read the view's own; the
    // revision read nothing.
    expect(readPresentation).toHaveBeenCalledTimes(2);
    presentation.show({ id: "v2", presentation: {} });
    expect(readArrangement(presentation)).toEqual({});
    expect(readPresentation).toHaveBeenCalledTimes(3);
    // Back on the first view, its own changes are still there.
    presentation.show({ id: "v1", presentation: {} });
    expect(readArrangement(presentation)).toEqual({ "table.t.width": 150 });
  });

  it("saves a change to the default arrangement while no view is shown, removals included", async () => {
    installFakeClock();
    const store = openIndexedDBTab(new IDBFactory());
    const writes = vi.spyOn(store, "patchPresentation");
    const presentation = createPresentation({ store });
    observeUntilFinished(presentation);
    presentation.arrange({ "table.t.width": 120 });
    expect(readArrangement(presentation)).toEqual({ "table.t.width": 120 });
    await flushPreferences(writes);
    expect(await store.readPresentation("default")).toEqual({
      "table.t.width": 120,
    });
    presentation.arrange({ "table.t.width": undefined });
    expect(readArrangement(presentation)).toEqual({});
    await flushPreferences(writes);
    expect(await store.readPresentation("default")).toEqual({});
  });

  it("saves a change to the shown view's own preferences, never the default arrangement", async () => {
    installFakeClock();
    const store = openIndexedDBTab(new IDBFactory());
    await store.create({
      id: "v1",
      name: "Wide",
      query: "",
      presentation: {},
    });
    await store.patchPresentation("default", { "table.t.width": 100 });
    const writes = vi.spyOn(store, "patchPresentation");
    const presentation = createPresentation({ store });
    observeUntilFinished(presentation);
    presentation.show({ id: "v1", presentation: { "table.t.width": 120 } });
    presentation.arrange({ "table.t.width": 180 });
    await flushPreferences(writes);
    expect(await store.readPresentation({ view: "v1" })).toEqual({
      "table.t.width": 180,
    });
    expect(await store.readPresentation("default")).toEqual({
      "table.t.width": 100,
    });
    expect(readArrangement(presentation)).toEqual({ "table.t.width": 180 });
  });

  it("shows a change another tab makes to the arrangement", async () => {
    installFakeClock();
    const indexedDB = new IDBFactory();
    const store = openIndexedDBTab(indexedDB);
    const writes = vi.spyOn(store, "patchPresentation");
    const presentation = createPresentation({ store });
    observeUntilFinished(presentation);
    presentation.arrange({ "table.t.width": 120 });
    await flushPreferences(writes);
    expect(await store.readPresentation("default")).toEqual({
      "table.t.width": 120,
    });
    await openIndexedDBTab(indexedDB).patchPresentation("default", {
      "table.t.width": 200,
    });
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({ "table.t.width": 200 });
    });
  });

  it("keeps both changes when two tabs change different keys", async () => {
    installFakeClock();
    const indexedDB = new IDBFactory();
    const mineStore = openIndexedDBTab(indexedDB);
    const theirsStore = openIndexedDBTab(indexedDB);
    const mineWrites = vi.spyOn(mineStore, "patchPresentation");
    const theirsWrites = vi.spyOn(theirsStore, "patchPresentation");
    const mine = createPresentation({ store: mineStore });
    const theirs = createPresentation({ store: theirsStore });
    observeUntilFinished(mine);
    observeUntilFinished(theirs);
    mine.arrange({ "table.t.width.name": 120 });
    theirs.arrange({ "table.t.width.status": 80 });
    // Both writes go out and land; each tab then hears the other's.
    await flushPreferences(mineWrites);
    await flushPreferences(theirsWrites);
    await vi.waitFor(() => {
      expect(readArrangement(mine)).toEqual({
        "table.t.width.name": 120,
        "table.t.width.status": 80,
      });
      expect(readArrangement(theirs)).toEqual(readArrangement(mine));
    });
  });

  it("keeps changes made while a read was out, removals included", async () => {
    const read = createDeferred<Record<string, number>>();
    const presentation = createPresentation({
      store: createStandInPersistor({
        readPresentation: () => read.promise,
      }),
    });
    observeUntilFinished(presentation);
    presentation.arrange({ "table.t.width": 120, "table.t.height": undefined });
    read.resolve({
      "table.t.width": 90,
      "table.t.height": 30,
      "table.t.depth": 4,
    });
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({
        "table.t.width": 120,
        "table.t.depth": 4,
      });
    });
  });

  it("keeps a change a read began before, once the write it went out in has landed", async () => {
    installFakeClock();
    const read = createDeferred<Record<string, number>>();
    const presentation = createPresentation({
      store: createStandInPersistor({
        readPresentation: () => read.promise,
      }),
    });
    observeUntilFinished(presentation);
    presentation.arrange({ "table.t.width": 120 });
    // The write goes out and lands while the read is still out. The read
    // brings a key of its own, so the wait is for the read to have landed.
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    read.resolve({ "table.t.width": 90, "table.t.depth": 4 });
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({
        "table.t.width": 120,
        "table.t.depth": 4,
      });
    });
  });

  it("keeps a newer change through a read that lands after the older write succeeded", async () => {
    installFakeClock();
    const older = createDeferred<PreferenceResult>();
    const newer = createDeferred<PreferenceResult>();
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise)
      .mockResolvedValue({ status: "saved" });
    let notifyChange = (): void => {};
    const presentation = createPresentation({
      store: createStandInPersistor({
        readPresentation: async () => ({
          "table.t.width": 120,
          "table.t.seen": 1,
        }),
        patchPresentation,
        subscribe: (listener) => {
          notifyChange = listener;
          return () => {};
        },
      }),
    });
    observeUntilFinished(presentation);
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({
        "table.t.width": 120,
        "table.t.seen": 1,
      });
    });
    presentation.arrange({ "table.t.width": 120 });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    presentation.arrange({ "table.t.width": 130 });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    expect(patchPresentation).toHaveBeenCalledTimes(2);
    // The older write lands; the newer key is still in flight, so the read
    // its notice brings — answering the older value — cannot take it back.
    // The read's own key shows the read has landed.
    older.resolve({ status: "saved" });
    presentation.arrange({ "table.t.seen": undefined });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    notifyChange();
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({
        "table.t.width": 130,
        "table.t.seen": 1,
      });
    });
    newer.resolve({ status: "saved" });
  });

  it("reports the defaults' read failure before the shown view's", async () => {
    const readPresentation = vi
      .fn<Persistor["readPresentation"]>()
      .mockImplementation(async (target) => {
        throw new Error(
          target === "default" ? "defaults locked" : "view locked",
        );
      });
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    observeUntilFinished(presentation);
    presentation.show({ id: "v1", presentation: {} });
    await vi.waitFor(() => {
      expect(readPresentation).toHaveBeenCalledTimes(2);
    });
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBe(
        "defaults locked",
      );
    });
  });

  it("keeps a change not yet written through a read that began before it was", async () => {
    const readPresentation = vi.fn<Persistor["readPresentation"]>(async () => ({
      "table.t.width": 90,
    }));
    let notifyChange = (): void => {};
    const presentation = createPresentation({
      store: createStandInPersistor({
        readPresentation,
        subscribe: (listener) => {
          notifyChange = listener;
          return () => {};
        },
      }),
    });
    observeUntilFinished(presentation);
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({ "table.t.width": 90 });
    });
    presentation.arrange({ "table.t.width": 120 });
    notifyChange();
    // The read the notice began has answered.
    await settleCalls(readPresentation);
    expect(readArrangement(presentation)).toEqual({ "table.t.width": 120 });
  });

  it("takes only the latest read, whichever answers first", async () => {
    const reads: Deferred<Record<string, number>>[] = [];
    const presentation = createPresentation({
      store: createStandInPersistor({
        readPresentation: () => {
          const read = createDeferred<Record<string, number>>();
          reads.push(read);
          return read.promise;
        },
      }),
    });
    observeUntilFinished(presentation);
    presentation.show({ id: "v1", presentation: {} });
    // Observing read the default; showing read the view's own; refreshing
    // read both again.
    presentation.refresh();
    expect(reads).toHaveLength(4);
    reads.at(2)?.resolve({ "table.t.width": 90 });
    reads.at(3)?.resolve({ own: 1 });
    await vi.waitFor(() => {
      expect(readArrangement(presentation)).toEqual({ own: 1 });
    });
    reads.at(0)?.resolve({ stale: 1 });
    reads.at(1)?.resolve({ stale: 2 });
    await Promise.allSettled(reads.map(({ promise }) => promise));
    expect(readArrangement(presentation)).toEqual({ own: 1 });
    presentation.show(null);
    expect(readArrangement(presentation)).toEqual({ "table.t.width": 90 });
  });

  it("reports preferences it cannot read, and clears the report once it can", async () => {
    const readPresentation = vi
      .fn<Persistor["readPresentation"]>()
      .mockRejectedValueOnce(new Error("view storage is unavailable: blocked"))
      .mockResolvedValue({});
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    observeUntilFinished(presentation);
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBe(
        "view storage is unavailable: blocked",
      );
    });
    presentation.refresh();
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBeNull();
    });
  });

  it("reports the shown view's preferences it cannot read, apart from the defaults", async () => {
    const readPresentation = vi
      .fn<Persistor["readPresentation"]>()
      .mockImplementation(async (target) => {
        if (target !== "default") {
          throw new Error("view storage failed: the view's record is locked");
        }
        return {};
      });
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    observeUntilFinished(presentation);
    presentation.show({ id: "v1", presentation: {} });
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBe(
        "view storage failed: the view's record is locked",
      );
    });
    readPresentation.mockResolvedValue({});
    presentation.refresh();
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBeNull();
    });
  });

  it("drops a view's read that fails after the view has left", async () => {
    const late = createDeferred<Record<string, number>>();
    const readPresentation = vi
      .fn<Persistor["readPresentation"]>()
      .mockImplementation((target) =>
        target === "default" ? Promise.resolve({}) : late.promise,
      );
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    observeUntilFinished(presentation);
    presentation.show({ id: "v1", presentation: {} });
    presentation.show(null);
    late.reject(new Error("too late"));
    await Promise.allSettled([late.promise]);
    expect(presentation.state.get().presentationReason).toBeNull();
  });

  it("ignores a read failure an earlier read reports late", async () => {
    const early = createDeferred<Record<string, number>>();
    const readPresentation = vi
      .fn<Persistor["readPresentation"]>()
      .mockReturnValueOnce(early.promise)
      .mockResolvedValue({});
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    observeUntilFinished(presentation);
    presentation.refresh();
    early.reject(new Error("too late"));
    await Promise.allSettled([early.promise]);
    expect(presentation.state.get().presentationReason).toBeNull();
  });

  it("drops a change to a view the store no longer has: nothing reported, nothing retried", async () => {
    installFakeClock();
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>(
      async () => ({ status: "missing" }),
    );
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    const release = observeUntilFinished(presentation);
    presentation.show({ id: "gone", presentation: {} });
    presentation.arrange({ "table.t.width": 120 });
    await flushPreferences(patchPresentation);
    expect(patchPresentation).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(WRITE_DEADLINE);
    // The session hears the view is gone and leaves it; the change left
    // with the view, and a refresh has nothing to write again — the
    // release flushes whatever gathered.
    presentation.show(null);
    expect(presentation.state.get()).toEqual({
      presentation: {},
      own: {},
      presentationReason: null,
    });
    presentation.refresh();
    release();
    expect(patchPresentation).toHaveBeenCalledTimes(1);
    // Shown again, the view starts from what the store has: nothing.
    presentation.show({ id: "gone", presentation: {} });
    expect(readArrangement(presentation)).toEqual({});
  });

  it("reports the shown view's read failure for that view alone", async () => {
    const readPresentation = vi
      .fn<Persistor["readPresentation"]>()
      .mockImplementation(async (target) => {
        if (target !== "default" && target.view === "a") {
          throw new Error("view storage failed: locked");
        }
        return {};
      });
    const presentation = createPresentation({
      store: createStandInPersistor({ readPresentation }),
    });
    const release = presentation.observe();
    presentation.show({ id: "a", presentation: {} });
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBe(
        "view storage failed: locked",
      );
    });
    release();
    // Shown unobserved, the next view reads nothing — and inherits no
    // failure from the last.
    presentation.show({ id: "b", presentation: {} });
    expect(presentation.state.get().presentationReason).toBeNull();
  });

  it("keeps a change it could not save, reported, through later reads, until retried", async () => {
    installFakeClock();
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockRejectedValueOnce(new Error("view storage failed: quota exceeded"))
      .mockResolvedValue({ status: "saved" });
    let notifyChange = (): void => {};
    const presentation = createPresentation({
      store: createStandInPersistor({
        patchPresentation,
        subscribe: (listener) => {
          notifyChange = listener;
          return () => {};
        },
      }),
    });
    observeUntilFinished(presentation);
    presentation.arrange({ "table.t.width": 120 });
    await flushPreferences(patchPresentation);
    expect(presentation.state.get().presentationReason).toBe(
      "view storage failed: quota exceeded",
    );
    // Read again, and another key written: still unsaved, still reported.
    notifyChange();
    presentation.arrange({ "table.t.height": 1 });
    await flushPreferences(patchPresentation);
    expect(patchPresentation).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(WRITE_DEADLINE);
    expect(presentation.state.get()).toEqual({
      presentation: { "table.t.width": 120, "table.t.height": 1 },
      own: { "table.t.width": 120, "table.t.height": 1 },
      presentationReason: "view storage failed: quota exceeded",
    });
    presentation.refresh();
    await flushPreferences(patchPresentation);
    expect(presentation.state.get().presentationReason).toBeNull();
    expect(patchPresentation).toHaveBeenLastCalledWith("default", {
      "table.t.width": 120,
    });
  });

  it("writes again the shown view's preferences whose write failed", async () => {
    installFakeClock();
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockRejectedValueOnce(new Error("view storage failed"))
      .mockResolvedValue({ status: "saved" });
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    presentation.show({ id: "v1", presentation: {} });
    presentation.arrange({ "table.t.width": 120 });
    await flushPreferences(patchPresentation);
    expect(presentation.state.get().presentationReason).toBe(
      "view storage failed",
    );
    presentation.refresh();
    await flushPreferences(patchPresentation);
    expect(presentation.state.get().presentationReason).toBeNull();
    expect(patchPresentation).toHaveBeenLastCalledWith(
      { view: "v1" },
      { "table.t.width": 120 },
    );
  });

  it("lets a later change own its key: an older write failing late reports nothing", async () => {
    installFakeClock();
    const older = createDeferred<PreferenceResult>();
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockReturnValueOnce(older.promise)
      // The later write never settles: only the older one can report.
      .mockReturnValue(new Promise(() => {}));
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    presentation.arrange({ "table.t.width": 120 });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    expect(patchPresentation).toHaveBeenCalledTimes(1);
    presentation.arrange({ "table.t.width": 130 });
    older.reject(new Error("view storage failed"));
    // The later write goes out; the older one's failure has landed. The
    // later write never settles, so the case waits on the older alone.
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    await older.promise.catch(() => {});
    expect(patchPresentation).toHaveBeenCalledTimes(2);
    expect(presentation.state.get()).toEqual({
      presentation: { "table.t.width": 130 },
      own: { "table.t.width": 130 },
      presentationReason: null,
    });
  });

  it("writes a burst of changes to one target once, merged", async () => {
    installFakeClock();
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>(
      async () => ({ status: "saved" }),
    );
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    presentation.arrange({ "table.t.width": 100 });
    presentation.arrange({ "table.t.width": 110, "table.t.height": 20 });
    presentation.arrange({ "table.t.width": 120 });
    expect(readArrangement(presentation)).toEqual({
      "table.t.width": 120,
      "table.t.height": 20,
    });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY - 1);
    expect(patchPresentation).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await vi.advanceTimersByTimeAsync(WRITE_DEADLINE);
    expect(patchPresentation.mock.calls).toEqual([
      ["default", { "table.t.width": 120, "table.t.height": 20 }],
    ]);
  });

  it("writes a burst that keeps coming at the deadline, then the rest when it stops", async () => {
    installFakeClock();
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>(
      async () => ({ status: "saved" }),
    );
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    // A key held down: a change every 100ms, each restarting the timer.
    for (let step = 1; step <= 12; step += 1) {
      presentation.arrange({ "table.t.width": 100 + step });
      await vi.advanceTimersByTimeAsync(100);
    }
    // Written once at the deadline, a second after the first change.
    expect(patchPresentation.mock.calls).toEqual([
      ["default", { "table.t.width": 110 }],
    ]);
    await vi.advanceTimersByTimeAsync(200);
    expect(patchPresentation.mock.calls).toEqual([
      ["default", { "table.t.width": 110 }],
      ["default", { "table.t.width": 112 }],
    ]);
  });

  it("writes a burst held past its deadline on the next turn, never after a negative delay", async () => {
    installFakeClock();
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>(
      async () => ({ status: "saved" }),
    );
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    const schedule = vi.spyOn(globalThis, "setTimeout");
    presentation.arrange({ "table.t.width": 100 });
    // The page was held past the deadline before the write's timer ran.
    vi.setSystemTime(Date.now() + WRITE_DEADLINE + 1);
    presentation.arrange({ "table.t.width": 120 });
    expect(schedule.mock.calls.at(-1)?.at(1)).toBe(0);
    await vi.advanceTimersByTimeAsync(0);
    expect(patchPresentation.mock.calls).toEqual([
      ["default", { "table.t.width": 120 }],
    ]);
  });

  it("writes the changes still gathering when the last observer releases, once", async () => {
    installFakeClock();
    const patchPresentation = vi.fn<Persistor["patchPresentation"]>(
      async () => ({ status: "saved" }),
    );
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    const first = presentation.observe();
    const second = presentation.observe();
    presentation.arrange({ "table.t.width": 100 });
    first();
    first();
    expect(patchPresentation).not.toHaveBeenCalled();
    second();
    expect(patchPresentation).toHaveBeenCalledWith("default", {
      "table.t.width": 100,
    });
    // The timer that was gathering the change does not write it again.
    await vi.advanceTimersByTimeAsync(WRITE_DEADLINE);
    expect(patchPresentation).toHaveBeenCalledTimes(1);
  });

  it("settles a write still in flight at release into the layer it was made in", async () => {
    const writing = createDeferred<PreferenceResult>();
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockReturnValueOnce(writing.promise)
      .mockResolvedValue({ status: "saved" });
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation }),
    });
    const release = presentation.observe();
    presentation.arrange({ "table.t.width": 100 });
    release();
    expect(patchPresentation).toHaveBeenCalledTimes(1);
    // Observed again before the write lands: the read cannot outrun it.
    observeUntilFinished(presentation);
    writing.reject(new Error("view storage failed"));
    await vi.waitFor(() => {
      expect(presentation.state.get().presentationReason).toBe(
        "view storage failed",
      );
    });
    expect(readArrangement(presentation)).toEqual({ "table.t.width": 100 });
  });

  it("stops hearing the store once the last observer releases", () => {
    const unsubscribe = vi.fn();
    const subscribe = vi.fn(() => unsubscribe);
    const presentation = createPresentation({
      store: createStandInPersistor({ subscribe }),
    });
    const first = presentation.observe();
    const second = presentation.observe();
    expect(subscribe).toHaveBeenCalledTimes(1);
    first();
    expect(unsubscribe).not.toHaveBeenCalled();
    second();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  describe("without a store", () => {
    it("resizes and removes widths in memory, exactly as over a store, and claims nothing saved", async () => {
      installFakeClock();
      const presentation = createPresentation();
      observeUntilFinished(presentation);
      presentation.arrange({ "table.t.width.name": 120 });
      expect(readArrangement(presentation)).toEqual({
        "table.t.width.name": 120,
      });
      presentation.show({
        id: "v1",
        presentation: { "table.t.width.name": 300 },
      });
      expect(readArrangement(presentation)).toEqual({
        "table.t.width.name": 300,
      });
      presentation.arrange({ "table.t.width.name": 150 });
      presentation.show(null);
      expect(readArrangement(presentation)).toEqual({
        "table.t.width.name": 120,
      });
      // The view's own layer was kept for it: shown again, it is read back.
      presentation.show({
        id: "v1",
        presentation: { "table.t.width.name": 300 },
      });
      await vi.waitFor(() => {
        expect(readArrangement(presentation)).toEqual({
          "table.t.width.name": 150,
        });
      });
      presentation.arrange({ "table.t.width.name": undefined });
      expect(readArrangement(presentation)).toEqual({
        "table.t.width.name": 300,
      });
      expect(presentation.state.get().presentationReason).toBeNull();
    });

    it.each([
      [
        "in memory",
        async (): Promise<Scripted> => {
          const store = createMemoryPersistor();
          return { store, presentation: createPresentation({ store }) };
        },
      ],
      [
        "over IndexedDB",
        async (): Promise<Scripted> => {
          const store = openIndexedDBTab(new IDBFactory());
          // The view the script shows exists, so its own preferences are kept.
          await store.create({
            id: "v1",
            name: "Wide",
            query: "",
            presentation: {},
          });
          return { store, presentation: createPresentation({ store }) };
        },
      ],
    ])("runs one script to the same states %s", async (_where, make) => {
      installFakeClock();
      const { store, presentation } = await make();
      const writes = vi.spyOn(store, "patchPresentation");
      const states: PreferencesState[] = [];
      presentation.state.subscribe(() => {
        states.push(presentation.state.get());
      });
      observeUntilFinished(presentation);
      presentation.arrange({
        "table.t.width": 100,
        "table.t.density": "dense",
      });
      presentation.show({ id: "v1", presentation: { "table.t.width": 200 } });
      presentation.arrange({ "table.t.width": 150 });
      presentation.show(null);
      presentation.arrange({ "table.t.density": undefined });
      // The view's own change lands before the view is shown again, so
      // its read finds it.
      await flushPreferences(writes);
      expect(await store.readPresentation({ view: "v1" })).toEqual({
        "table.t.width": 150,
      });
      presentation.show({ id: "v1", presentation: { "table.t.width": 200 } });
      await vi.waitFor(() => {
        expect(readArrangement(presentation)).toEqual({ "table.t.width": 150 });
      });
      expect(states.map((state) => state.presentation)).toEqual([
        { "table.t.width": 100, "table.t.density": "dense" },
        { "table.t.width": 200 },
        { "table.t.width": 150 },
        { "table.t.width": 100, "table.t.density": "dense" },
        { "table.t.width": 100 },
        { "table.t.width": 150 },
      ]);
      expect(states.every((state) => state.presentationReason === null)).toBe(
        true,
      );
    });

    it("keeps the arrangement for the session, across observations", async () => {
      installFakeClock();
      const presentation = createPresentation();
      const release = presentation.observe();
      presentation.arrange({ "table.t.density": "dense" });
      release();
      observeUntilFinished(presentation);
      await vi.advanceTimersByTimeAsync(WRITE_DEADLINE);
      expect(readArrangement(presentation)).toEqual({
        "table.t.density": "dense",
      });
    });
  });
});

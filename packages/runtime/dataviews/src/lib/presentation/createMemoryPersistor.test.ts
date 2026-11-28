import { describe, expect, it, vi } from "vitest";
import createMemoryPersistor from "./createMemoryPersistor.js";

describe("createMemoryPersistor", () => {
  it("starts holding a restored arrangement at the view it was drawn under, or as the default", async () => {
    const presentation = { "table.t.width.name": 240 };
    const store = createMemoryPersistor({
      restored: { view: null, presentation },
    });
    expect(await store.readPresentation("default")).toEqual(presentation);
    expect(await store.readPresentation({ view: "v1" })).toEqual({});
    await store.patchPresentation("default", {
      "table.t.width.name": undefined,
    });
    expect(await store.readPresentation("default")).toEqual({});
    // The arrangement given is copied, never written through.
    expect(presentation).toEqual({ "table.t.width.name": 240 });
    const underView = createMemoryPersistor({
      restored: { view: "v1", presentation },
    });
    expect(await underView.readPresentation({ view: "v1" })).toEqual(
      presentation,
    );
    expect(await underView.readPresentation("default")).toEqual({});
  });

  it("reads nothing at a target until something is written there", async () => {
    const store = createMemoryPersistor();
    expect(await store.readPresentation("default")).toEqual({});
    expect(await store.readPresentation({ view: "v1" })).toEqual({});
  });

  it("keeps one record per key per target, and removes a key set to undefined", async () => {
    const store = createMemoryPersistor();
    await store.patchPresentation("default", { width: 100, density: "dense" });
    await store.patchPresentation({ view: "v1" }, { width: 200 });
    await store.patchPresentation("default", {
      width: 120,
      density: undefined,
    });
    expect(await store.readPresentation("default")).toEqual({ width: 120 });
    expect(await store.readPresentation({ view: "v1" })).toEqual({
      width: 200,
    });
  });

  it("answers every write as saved, whatever view it names", async () => {
    const store = createMemoryPersistor();
    expect(
      await store.patchPresentation({ view: "nothing" }, { width: 1 }),
    ).toEqual({ status: "saved" });
  });

  it("tells its listeners of a write before the write resolves, until they unsubscribe", async () => {
    const store = createMemoryPersistor();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    const writing = store.patchPresentation("default", { width: 1 });
    expect(listener).toHaveBeenCalledTimes(1);
    await writing;
    stop();
    await store.patchPresentation("default", { width: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  describe("clearPresentation", () => {
    const stored = {
      "table.t.width.owner": 120,
      "table.t.width.owner.name": 80,
      "table.t.order": ["owner", "name"],
      "table.tt.hidden": ["cpu"],
      "table.u.hidden": ["name"],
    };

    it.each([
      {
        scopes: ["table.t.width.owner"],
        left: [
          "table.t.width.owner.name",
          "table.t.order",
          "table.tt.hidden",
          "table.u.hidden",
        ],
      },
      { scopes: ["table.t"], left: ["table.tt.hidden", "table.u.hidden"] },
      {
        scopes: ["table.t.width.owner", "table.u"],
        left: ["table.t.width.owner.name", "table.t.order", "table.tt.hidden"],
      },
      { scopes: ["table"], left: [] },
      { scopes: undefined, left: [] },
    ] as const)("clears $scopes and leaves $left", async ({ scopes, left }) => {
      const store = createMemoryPersistor();
      await store.patchPresentation("default", stored);
      await store.patchPresentation({ view: "v1" }, stored);
      expect(await store.clearPresentation("default", scopes)).toEqual({
        status: "saved",
      });
      expect(Object.keys(await store.readPresentation("default"))).toEqual(
        left,
      );
      // Another target keeps every key.
      expect(await store.readPresentation({ view: "v1" })).toEqual(stored);
    });

    it("answers a clear as saved, whatever view it names", async () => {
      const store = createMemoryPersistor();
      expect(await store.clearPresentation({ view: "nothing" })).toEqual({
        status: "saved",
      });
    });

    it("tells its listeners of a clear before it resolves", async () => {
      const store = createMemoryPersistor();
      await store.patchPresentation("default", stored);
      const listener = vi.fn();
      store.subscribe(listener);
      const clearing = store.clearPresentation("default", ["table.t"]);
      expect(listener).toHaveBeenCalledTimes(1);
      await clearing;
    });

    it("lets a later patch win for its key", async () => {
      const store = createMemoryPersistor();
      await store.patchPresentation("default", stored);
      await store.clearPresentation("default", ["table.t"]);
      await store.patchPresentation("default", { "table.t.order": ["name"] });
      expect(await store.readPresentation("default")).toEqual({
        "table.t.order": ["name"],
        "table.tt.hidden": ["cpu"],
        "table.u.hidden": ["name"],
      });
    });
  });
});

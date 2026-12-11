import { describe, expect, it, vi } from "vitest";
import createMemoryPersistor from "./createMemoryPersistor.js";

describe("createMemoryPersistor", () => {
  it("reads nothing at a target until something is written there", async () => {
    const store = createMemoryPersistor();
    expect(await store.readPresentation("default")).toEqual({});
    expect(await store.readPresentation({ view: "v1" })).toEqual({});
  });

  it("keeps one record per key per target, and removes a key set to undefined", async () => {
    const store = createMemoryPersistor();
    await store.patchPresentation("default", {
      "table.t.width": 100,
      "table.t.density": "dense",
    });
    await store.patchPresentation({ view: "v1" }, { "table.t.width": 200 });
    await store.patchPresentation("default", {
      "table.t.width": 120,
      "table.t.density": undefined,
    });
    expect(await store.readPresentation("default")).toEqual({
      "table.t.width": 120,
    });
    expect(await store.readPresentation({ view: "v1" })).toEqual({
      "table.t.width": 200,
    });
  });

  it("answers every write as saved, whatever view it names", async () => {
    const store = createMemoryPersistor();
    expect(
      await store.patchPresentation(
        { view: "nothing" },
        { "table.t.width": 1 },
      ),
    ).toEqual({ status: "saved" });
  });

  it("tells its listeners of a write before the write resolves, until they unsubscribe", async () => {
    const store = createMemoryPersistor();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    const writing = store.patchPresentation("default", { "table.t.width": 1 });
    expect(listener).toHaveBeenCalledTimes(1);
    await writing;
    stop();
    await store.patchPresentation("default", { "table.t.width": 2 });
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

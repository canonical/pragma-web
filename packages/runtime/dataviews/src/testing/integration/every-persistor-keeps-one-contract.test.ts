/**
 * Every persistor keeps the default arrangement in one way: a record per
 * key, patched and cleared without touching the others, and its listeners
 * told before the write that made a change resolves.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import { openIndexedDBTab } from "../../../testing/index.js";
import {
  createMemoryPersistor,
  type Persistor,
} from "../../lib/presentation/index.js";

const PERSISTORS = [
  ["memory", () => createMemoryPersistor()],
  ["IndexedDB", () => openIndexedDBTab(new IDBFactory())],
] as const satisfies readonly (readonly [string, () => Persistor])[];

describe.each(PERSISTORS)("a persistor over %s", (_name, createPersistor) => {
  it("starts empty", async () => {
    expect(await createPersistor().readPresentation("default")).toEqual({});
  });

  it("patches key by key, and removes a key patched to undefined", async () => {
    const persistor = createPersistor();
    await persistor.patchPresentation("default", {
      "table.t.width.name": 120,
      "table.t.hidden": ["cpu"],
    });
    expect(
      await persistor.patchPresentation("default", {
        "table.t.width.name": undefined,
        "table.t.order": ["cpu", "name"],
      }),
    ).toEqual({ status: "saved" });
    expect(await persistor.readPresentation("default")).toEqual({
      "table.t.hidden": ["cpu"],
      "table.t.order": ["cpu", "name"],
    });
  });

  it("clears the keys in the scopes alone, then every key without any", async () => {
    const persistor = createPersistor();
    await persistor.patchPresentation("default", {
      "table.t.width.name": 120,
      "table.t.width.name.first": 80,
      "table.u.hidden": ["cpu"],
    });
    await persistor.clearPresentation("default", ["table.t.width.name"]);
    expect(await persistor.readPresentation("default")).toEqual({
      "table.t.width.name.first": 80,
      "table.u.hidden": ["cpu"],
    });
    await persistor.clearPresentation("default");
    expect(await persistor.readPresentation("default")).toEqual({});
  });

  it("tells its listeners before a write resolves, until they unsubscribe", async () => {
    const persistor = createPersistor();
    const order: string[] = [];
    const release = persistor.subscribe(() => {
      order.push("heard");
    });
    await persistor.patchPresentation("default", { "table.t.hidden": ["a"] });
    order.push("resolved");
    expect(order).toEqual(["heard", "resolved"]);
    release();
    await persistor.patchPresentation("default", { "table.t.hidden": ["b"] });
    expect(order).toEqual(["heard", "resolved"]);
  });
});

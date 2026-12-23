/**
 * Regression: a stored default arrangement does not cover one restored under
 * a view.
 *
 * Before the fix, an arrangement restored under a view was drawn beneath the
 * default arrangement. Once the store's defaults were read, a stored value
 * for the same key covered the view's until the view opened, and the page
 * flashed the default arrangement in between.
 *
 * Restated: nothing is restored from `initialState` any more. The open
 * view's arrangement comes from the view as saved and the viewer's changes
 * to it in the persistor, and the stored default never covers it.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  declare,
  observeUntilFinished,
  openIndexedDBTab,
  readId,
  waitForState,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import { createSavedViews } from "../../lib/views/index.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed"] },
    { field: "cores", kind: "number" },
  ],
});

describe("regression 0041 — a stored default covered the restored view arrangement", () => {
  it("draws the open view's arrangement over the stored default", async () => {
    const store = openIndexedDBTab(new IDBFactory());
    await store.create({
      id: "v1",
      name: "Failed",
      query: "status=failed",
      presentation: { "table.t.hidden": ["cores"] },
    });
    await store.patchPresentation("default", {
      "table.t.hidden": [],
      "table.t.width.status": 80,
    });
    await store.patchPresentation(
      { view: "v1" },
      { "table.t.width.cores": 60 },
    );
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      views: createSavedViews(store),
      persistor: store,
      initialState: { query: "view=v1&status=failed" },
    });
    const { preferences } = provider.store;
    // Nothing is drawn from the initial state: the declared columns.
    expect(preferences.state.get().presentation).toEqual({});
    const drawn: unknown[] = [];
    preferences.state.subscribe(() => {
      drawn.push(preferences.state.get().presentation);
    });
    observeUntilFinished(provider);
    await waitForState(
      preferences.state.subscribe,
      () => {
        const { presentation } = preferences.state.get();
        return (
          presentation["table.t.width.cores"] === 60 &&
          JSON.stringify(presentation["table.t.hidden"]) === '["cores"]'
        );
      },
      "the view opened over its own preferences",
    );
    // No state in between draws the stored default.
    for (const presentation of drawn) {
      expect(presentation).not.toHaveProperty(["table.t.width.status"]);
      expect(presentation).not.toHaveProperty(["table.t.hidden"], []);
    }
    expect(preferences.state.get().presentation).toEqual({
      "table.t.hidden": ["cores"],
      "table.t.width.cores": 60,
    });
  });
});

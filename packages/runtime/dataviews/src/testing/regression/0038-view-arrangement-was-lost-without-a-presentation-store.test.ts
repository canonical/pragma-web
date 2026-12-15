/**
 * Regression: an arrangement restored under a view outlives the view's read
 * when the provider keeps its arrangement in memory.
 *
 * Before the fix, the memory a provider with no presentation store kept
 * started holding a restored arrangement only as the default. One drawn
 * under a view — the viewer's own column width on top of the view's saved
 * order — was let go when the view's own preferences were read from that
 * memory, which held nothing for the view, and the width was lost.
 *
 * Restated: nothing is restored from `initialState` any more. The viewer's
 * own width under a view, kept in memory without a persistor, outlives the
 * view's own preferences read again from that memory.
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

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

const capabilities = declare({ filter: { status: ["isAny"] } });

describe("regression 0038 — a view arrangement was lost without a presentation store", () => {
  it("keeps the viewer's width under the view once the view's own preferences are read again", async () => {
    const views = openIndexedDBTab(new IDBFactory());
    await views.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: { "table.t.order": ["name"] },
    });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({ capabilities, answer: answerWith([]) })
        .source,
      views: createSavedViews(views),
      initialState: { query: "view=a&status=failed&page=1&size=50" },
    });
    const { preferences } = provider.store;
    observeUntilFinished(provider);
    await waitForState(
      preferences.state.subscribe,
      () => preferences.state.get().presentation["table.t.order"] !== undefined,
      "the view's saved order drawn",
    );
    expect(preferences.arrange({ "table.t.width.cores": 120 })).toBe(true);
    // The view's own preferences, read again from the session's memory.
    preferences.refresh();
    await waitForState(
      preferences.state.subscribe,
      () => preferences.state.get().own["table.t.width.cores"] === 120,
      "the view's own preferences read again",
    );
    expect(preferences.state.get().presentation).toEqual({
      "table.t.order": ["name"],
      "table.t.width.cores": 120,
    });
  });
});

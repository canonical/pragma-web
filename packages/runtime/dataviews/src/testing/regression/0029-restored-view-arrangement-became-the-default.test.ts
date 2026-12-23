/**
 * Regression: an arrangement restored under a view is never the default.
 *
 * Before the fix, a snapshot's arrangement was always restored as the
 * default arrangement. A server that drew view A — whose saved arrangement
 * hides a column — handed the client that arrangement, and a client keeping
 * its arrangement in memory went on hiding the column after the reader left
 * A, as if it were the reader's own.
 *
 * Restated: the snapshot a provider starts from is now its `initialState`,
 * which carries the query alone. The server draws the declared columns; the
 * view's arrangement comes from the saved view once it opens, and none of
 * it stays once the view is left.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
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
    { field: "cores", kind: "number", min: 1 },
  ],
});

describe("regression 0029 — a restored view arrangement became the default", () => {
  it("draws the view's arrangement once it opens, and none of it once the view is left", async () => {
    const hidden = { "table.t.hidden": ["cores"] };
    // The view store holds A; the arrangement lives in memory.
    const views = openIndexedDBTab(new IDBFactory());
    await views.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: hidden,
    });
    const { navigation } = createRecordingNavigation({
      params: "view=a&status=failed&page=1&size=50",
    });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
      views: createSavedViews(views),
      initialState: {
        query: "view=a&status=failed&page=1&size=50",
      },
    });
    const session = provider.views;
    if (session === null) {
      throw new Error("expected views over the store given");
    }
    // What the server drew, before anything observes: the declared columns.
    expect(provider.store.preferences.state.get().presentation).toEqual({});
    observeUntilFinished(provider);
    await waitForState(
      session.state.subscribe,
      () => session.state.get().current?.id === "a",
      "the view opened",
    );
    expect(provider.store.preferences.state.get().presentation).toEqual(hidden);

    // Back, to before the view was opened.
    navigation.navigate(new URLSearchParams("status=failed&page=1&size=50"), {
      history: "replace",
      keepsQuery: false,
    });

    expect(session.state.get().current).toBeNull();
    expect(provider.store.preferences.state.get().presentation).toEqual({});
  });
});

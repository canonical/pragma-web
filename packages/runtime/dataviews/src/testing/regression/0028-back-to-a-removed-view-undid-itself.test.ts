/**
 * Regression: Back to an entry naming a removed view keeps the query it
 * reached.
 *
 * Before the fix, adopting a query with its view moved the view before the
 * adopted state was published. The saved views, hearing an id no listed
 * view answered to, dropped it over the query the host still published —
 * the one being left — so Back to `view=A&status=failed` put the later
 * query back and replaced the entry Back had reached with it.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  observeUntilFinished,
  openIndexedDBTab,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";
import { createSavedViews } from "../../lib/views/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "cores", kind: "number", min: 1 },
  ],
});

describe("regression 0028 — Back to a removed view undid itself", () => {
  it("keeps the query Back reached, and respells its entry without the view's id", async () => {
    const store = openIndexedDBTab(new IDBFactory());
    await store.create({
      id: "a",
      name: "Failed",
      query: "status=failed",
      presentation: {},
    });
    const { navigation, writes, move } = createRecordingNavigation();
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({
          filter: { status: ["isAny"], cores: ["gte"] },
        }),
        answer: answerWith([]),
      }).source,
      navigation,
      views: createSavedViews(store),
    });
    const views = provider.views;
    if (views === null) {
      throw new Error("expected views over the store given");
    }
    observeUntilFinished(provider);
    await vi.waitFor(() => {
      expect(views.state.get().listing.status).toBe("ready");
    });
    await views.open("a");
    readProviderHost(provider).setPredicate({
      field: "cores",
      operator: "gte",
      operands: [8],
    });
    expect((await views.remove()).status).toBe("removed");
    writes.length = 0;

    // Back, to the entry the view was opened in.
    move("view=a&status=failed&page=1&size=50");

    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    expect(navigation.read().toString()).toBe("status=failed&page=1&size=50");
    expect(writes).toEqual([["status=failed&page=1&size=50", "replace"]]);
  });
});

/**
 * Regression: a collapse over the open view keeps the refused clauses beside
 * it.
 *
 * Before the fix, a transition was read as moving the view alone only when
 * the view differed from the location's. Opening or reverting to the view
 * already open, with a group collapsed, moves only what has no spelling:
 * yet the loop respelled the whole location, erasing a refused clause and its
 * report.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  createStandInViewStore,
  declare,
  observeUntilFinished,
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
  ],
});

describe("regression 0048 — a collapse over the open view erased a refused clause", () => {
  it("writes nothing and keeps the refused clause and its report", () => {
    const { navigation, writes } = createRecordingNavigation({
      params: "view=v1&status=melted",
    });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
      // The listing still loading: the view stays named.
      views: createSavedViews(
        createStandInViewStore({ list: () => new Promise(() => {}) }),
      ),
    });
    observeUntilFinished(provider);
    writes.length = 0;
    const { slice, window } = provider.store.query.state.get();
    readProviderHost(provider).adopt(
      { slice, window: { ...window, collapsed: [["failed"]] } },
      "view",
      "v1",
    );
    expect(writes).toEqual([]);
    expect(navigation.read().get("status")).toBe("melted");
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["status"]);
  });
});

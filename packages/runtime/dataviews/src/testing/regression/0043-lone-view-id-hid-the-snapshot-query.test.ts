/**
 * Regression: a view id alone is no query for a provider keeping no views.
 *
 * Before the fix, a location carrying only `view=x` was read as carrying a
 * query whatever the provider kept. A provider given no views, started from
 * a snapshot, stood on the empty query that location decoded to instead:
 * the snapshot's query was dropped on the server and on the client alike.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});

describe("regression 0043 — a lone view id hid the snapshot's query", () => {
  it("stands on the snapshot's query, and spells the id out of the location", () => {
    const { navigation } = createRecordingNavigation({ params: "view=x" });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
      initialState: { query: "status=failed" },
    });
    const readStatus = () =>
      provider.store.query.state
        .get()
        .slice.filter.map(({ operands }) => operands);
    expect(readStatus()).toEqual([["failed"]]);
    observeUntilFinished(provider);
    expect(readStatus()).toEqual([["failed"]]);
    expect(navigation.read().get("status")).toBe("failed");
    expect(navigation.read().has("view")).toBe(false);
  });
});

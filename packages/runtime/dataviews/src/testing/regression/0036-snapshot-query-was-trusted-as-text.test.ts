/**
 * Regression: a snapshot query that is not text is read as none.
 *
 * Before the fix, a snapshot's query was trusted as text. A snapshot parsed
 * from a page carrying `"query": [1]` threw while the provider was built,
 * and `"query": null` was read as a parameter named `null`.
 *
 * The snapshot a provider starts from is now its `initialState`, which
 * carries the query alone; the case holds for it as it did.
 */

import { describe, expect, it } from "vitest";
import { createManualSource, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import { EMPTY_SLICE } from "../../lib/query/index.js";
import type { InitialState } from "../../lib/store/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "status", kind: "choices", options: ["failed"] }],
});

describe("regression 0036 — a snapshot query was trusted as text", () => {
  it.each([
    '{"query":[1],"presentation":{}}',
    '{"query":null,"presentation":{}}',
  ])("builds on %s at the empty query", (text) => {
    const initialState: InitialState = JSON.parse(text);
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({ capabilities: declare({}) }).source,
      initialState,
    });
    expect(provider.store.query.state.get().slice).toEqual(EMPTY_SLICE);
    expect(provider.store.query.state.get().refused).toEqual([]);
  });
});

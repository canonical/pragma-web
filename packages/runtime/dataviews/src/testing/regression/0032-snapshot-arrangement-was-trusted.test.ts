/**
 * Regression: a snapshot's arrangement is checked where it enters.
 *
 * Before the fix, a snapshot's arrangement was trusted as a keyed record. A
 * snapshot parsed from a page — JSON anyone could have written — carrying
 * `"presentation": null` threw while the provider was built, since the
 * session's memory store read the arrangement's entries.
 *
 * Restated: the snapshot a provider starts from is now its `initialState`,
 * which carries the query alone. An arrangement it carries anyway, a record
 * or not, is never read: the arrangement comes from a saved view or the
 * persistor.
 */

import { describe, expect, it } from "vitest";
import { createManualSource, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import type { InitialState } from "../../lib/store/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "status", kind: "choices", options: ["failed"] }],
});

describe("regression 0032 — a snapshot arrangement was trusted", () => {
  it.each([
    '{"query":"status=failed","presentation":null}',
    '{"query":"status=failed","presentation":{"table.t.hidden":["status"]}}',
  ])("builds and observes over %s, drawing no arrangement", (text) => {
    const initialState: InitialState = JSON.parse(text);
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
      }).source,
      initialState,
    });
    expect(provider.store.query.state.get().slice.filter).toHaveLength(1);
    expect(provider.store.preferences.state.get().presentation).toEqual({});
    const release = provider.observe();
    expect(provider.store.preferences.state.get().presentation).toEqual({});
    release();
  });
});

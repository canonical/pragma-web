/**
 * Regression: the first page a provider asks for is pending, not a refresh.
 *
 * Before the fix, the provider asked for its first page through `refresh()`,
 * and the coordinator labelled every refresh `refreshing` — a status that
 * means "rows kept on display while the same query is asked again". A table
 * that had never shown a row reported it was refreshing them.
 */

import { describe, expect, it } from "vitest";
import {
  buildPage,
  createManualSource,
  declare,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "cpu", kind: "number" }],
});

describe("regression 0004 — the first page is pending, a later one refreshing", () => {
  it("reports the first request from idle as pending, and a refresh over rows as refreshing", () => {
    const source = createManualSource({ capabilities: declare({}) });
    const provider = createDataViewsProvider({
      collection: machines,
      source: source.source,
    });
    const release = provider.observe();
    expect(provider.store.result.state.get().outcome.status).toBe("pending");
    expect(provider.store.result.state.get().outcome.rows).toBeNull();
    source
      .callAt(0)
      .deliver({ status: "succeeded", page: buildPage([{ id: "a" }]) });
    expect(provider.store.result.state.get().outcome.status).toBe("ready");
    provider.refresh();
    expect(provider.store.result.state.get().outcome.status).toBe("refreshing");
    expect(provider.store.result.state.get().outcome.rows).toEqual([
      { id: "a" },
    ]);
    release();
  });
});

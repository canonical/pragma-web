/**
 * Regression: a refresh nothing observes starts no source that must wait.
 *
 * Before the fix, `refresh()` on a provider nothing observed executed the
 * request and released it at once. A source that answers only after a
 * round trip — a query client, a Relay environment — started a fetch that
 * nobody would hear, on the server once per render, and the first observer
 * in the browser then fetched the same page again.
 */

import { describe, expect, it } from "vitest";
import { createManualSource, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "cpu", kind: "number" }],
});

describe("regression 0031 — a server refresh started a waiting source", () => {
  it("starts nothing, and the first observer asks once", () => {
    const source = createManualSource({ capabilities: declare({}) });
    const provider = createDataViewsProvider({
      collection: machines,
      source: source.source,
    });
    provider.refresh();
    expect(source.calls).toHaveLength(0);
    expect(provider.store.result.state.get().outcome.status).toBe("pending");

    const release = provider.observe();
    expect(source.calls).toHaveLength(1);
    expect(source.callAt(0).request.requestId).toBe(
      provider.store.result.state.get().pendingRequestId,
    );
    release();
  });
});

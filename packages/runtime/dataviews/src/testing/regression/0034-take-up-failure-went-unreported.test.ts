/**
 * Regression: taking up ready rows a source cannot run reports why.
 *
 * Before the fix, the source run took up ready rows nothing ran under the
 * request they answer, and a source that then threw, or refused the query,
 * completed that settled identity — which publishes nothing. The rows read
 * ready while the source was not live, and every later publication retried
 * the take-up in silence.
 */

import { describe, expect, it } from "vitest";
import { buildPage, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import type { Source } from "../../lib/source/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "cpu", kind: "number" }],
});

describe("regression 0034 — a take-up failure went unreported", () => {
  it("publishes the failure of a source that throws when taken up, over the rows it drew", () => {
    let executions = 0;
    const source: Source = {
      capabilities: declare({}),
      readDelivery: () => ({
        status: "succeeded",
        page: buildPage([{ id: "a" }]),
      }),
      execute() {
        executions += 1;
        throw new Error("the connection is gone");
      },
    };
    const provider = createDataViewsProvider({ collection: machines, source });
    provider.refresh();
    expect(provider.store.result.state.get().outcome.status).toBe("ready");
    const release = provider.observe();
    const { outcome } = provider.store.result.state.get();
    expect(outcome.status).toBe("refresh-failed");
    expect(outcome.problem).toMatchObject({
      status: "failed",
      failure: { reason: "the connection is gone" },
    });
    expect(outcome.rows).toEqual([{ id: "a" }]);
    // Once for the take-up, once for the request that reported it: settled.
    expect(executions).toBe(2);
    release();
  });
});

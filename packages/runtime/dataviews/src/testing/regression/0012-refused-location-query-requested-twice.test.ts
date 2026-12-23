/**
 * Regression: a location query the source refuses is refused once on start.
 *
 * Before the fix, the first observer adopted the location, the source
 * refused the request at once, and the provider — finding no request
 * pending — asked for the same query again, to be refused again: two
 * publications and a pending-then-failed flicker for one adoption.
 */

import { describe, expect, it } from "vitest";
import { createManualSource, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createMemoryNavigation } from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "cpu", kind: "number" }],
});

describe("regression 0012 — a refused location query is refused once", () => {
  it("publishes one refusal and asks for nothing more", () => {
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({}),
        // The source reaches page one only, as a cursor-less endpoint might.
        listRefusals: (query) =>
          query.window.page > 1
            ? [
                {
                  part: "window",
                  code: "unreachable-page",
                  field: null,
                  operator: null,
                  reason: "this source reaches its first page only",
                },
              ]
            : [],
      }).source,
      navigation: createMemoryNavigation({ params: "page=3" }),
    });
    const statuses: string[] = [];
    readProviderHost(provider).state.subscribe(() => {
      statuses.push(provider.store.result.state.get().outcome.status);
    });
    const release = provider.observe();
    expect(statuses).toEqual(["pending", "failed"]);
    expect(provider.store.result.state.get().outcome.problem?.status).toBe(
      "refused",
    );
    release();
  });
});

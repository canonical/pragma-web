/**
 * Regression: a queued write back to where the location stands keeps the
 * writes queued before it.
 *
 * Before the fix, the loop took any write the location read back at once as
 * landed, and every write before it with it. Behind a router applying writes
 * late, setting a filter and clearing it again wrote the spelling the
 * location still stood at: the filter's queued write was forgotten, and when
 * the router applied it the host adopted the filter and dropped it again,
 * publishing and requesting twice.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  declare,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});

describe("regression 0059 — a write back to the standing spelling dropped queued writes", () => {
  it("lands a filter set and cleared again without adopting either", () => {
    const memory = createMemoryNavigation({ params: "page=1&size=50" });
    const pending: URLSearchParams[] = [];
    const navigation: NavigationAdapter = {
      ...memory,
      navigate(next) {
        pending.push(next);
      },
    };
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
    });
    observeUntilFinished(provider);
    const host = readProviderHost(provider);
    host.setPredicate({
      field: "status",
      operator: "isAny",
      operands: ["failed"],
    });
    host.removePredicate("status", "isAny");
    expect(pending).toHaveLength(2);
    let published = 0;
    readProviderHost(provider).state.subscribe(() => {
      published += 1;
    });
    for (const next of pending.splice(0)) {
      memory.navigate(next, { history: "replace", keepsQuery: false });
    }
    expect(published).toBe(0);
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    expect(memory.read().toString()).toBe("page=1&size=50");
  });
});

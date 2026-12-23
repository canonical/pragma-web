/**
 * Regression: an observation made again before a write lands keeps awaiting
 * it.
 *
 * Before the fix, every observation forgot the writes the loop was awaiting.
 * A StrictMode mount observes, releases and observes again before a router
 * applying navigation later has applied anything: the second observation
 * wrote the first one's spelling again or adopted the location it had
 * written over, and each late landing then arrived as a move — dropping
 * what a snapshot's query was refused for, or adopting a query a reset had
 * left.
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
import type { Predicate } from "../../lib/query/index.js";
import type { InitialState } from "../../lib/store/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

/** A provider over a location at `href` whose writes wait in `pending`. */
const buildLagging = (params: string, initialState?: InitialState) => {
  const memory = createMemoryNavigation({ params });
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
    initialState,
  });
  return {
    memory,
    pending,
    provider,
    landAll: () => {
      for (const next of pending.splice(0)) {
        memory.navigate(next, { history: "replace", keepsQuery: false });
      }
    },
  };
};

describe("regression 0060 — observing again forgot a write in flight", () => {
  it("writes once, and keeps reporting the snapshot's refusals when it lands", () => {
    const { pending, provider, landAll } = buildLagging("", {
      query: "status=failed&owner__isSet=1",
    });
    const release = provider.observe();
    release();
    observeUntilFinished(provider);
    expect(pending).toHaveLength(1);
    landAll();
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["owner__isSet"]);
  });

  it("keeps a reset made before observing, adopting nothing it wrote over", () => {
    const { memory, provider, landAll } = buildLagging("status=running");
    provider.store.reset();
    const filters: (readonly Predicate[])[] = [];
    const stop = readProviderHost(provider).state.subscribe(() => {
      filters.push(provider.store.query.state.get().slice.filter);
    });
    const release = provider.observe();
    release();
    observeUntilFinished(provider);
    landAll();
    stop();
    expect(filters.flat().flatMap(({ operands }) => operands)).not.toContain(
      "running",
    );
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    expect(memory.read().toString()).toBe("page=1&size=50");
  });
});

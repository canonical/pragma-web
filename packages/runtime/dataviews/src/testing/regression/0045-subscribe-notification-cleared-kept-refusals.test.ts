/**
 * Regression: a location notifying as it is subscribed to clears no kept
 * refusal.
 *
 * Before the fix, an observation that wrote nothing awaited no echo, so a
 * location that calls its listener at once — as some adapters do — was read
 * as having moved. Observed again over the spelling the loop had already
 * written, the provider dropped what the snapshot's query was refused for.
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
import { createDataViewsProvider } from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

/** A location whose subscription calls the listener at once. */
const createNotifyingLocation = (params: string): NavigationAdapter => {
  const memory = createMemoryNavigation({ params });
  return {
    ...memory,
    subscribe(listener) {
      const stop = memory.subscribe(listener);
      listener();
      return stop;
    },
  };
};

describe("regression 0045 — a subscribe notification cleared kept refusals", () => {
  it("keeps reporting them when observed again over its own spelling", () => {
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation: createNotifyingLocation(""),
      initialState: { query: "status=failed&owner__isSet=1" },
    });
    const release = provider.observe();
    release();
    observeUntilFinished(provider);
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["owner__isSet"]);
  });
});

/**
 * Regression: a move made within the loop's own write is not overwritten.
 *
 * Before the fix, the loop read back the spelling it had written after every
 * write. A location listener that moved the location within that write had
 * its move adopted first — and then the stale read-back adopted the written
 * spelling over it, leaving the host on a query the location no longer
 * carried.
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
import { createMemoryNavigation } from "../../lib/navigation/index.js";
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

const createSource = () =>
  createManualSource({
    capabilities: declare({ filter: { status: ["isAny"] } }),
    answer: answerWith([]),
  }).source;

describe("regression 0055 — a write was read back over a listener's move", () => {
  it("keeps a move a location listener makes within the write", () => {
    const navigation = createMemoryNavigation({ params: "status=failed" });
    const provider = createDataViewsProvider({
      collection,
      source: createSource(),
      navigation,
    });
    observeUntilFinished(provider);
    const stop = navigation.subscribe(() => {
      if (navigation.read().get("status") === "running") {
        stop();
        navigation.navigate(new URLSearchParams("status=failed&size=25"), {
          history: "replace",
          keepsQuery: false,
        });
      }
    });
    readProviderHost(provider).setPredicate({
      field: "status",
      operator: "isAny",
      operands: ["running"],
    });
    expect(
      provider.store.query.state
        .get()
        .slice.filter.map(({ operands }) => operands),
    ).toEqual([["failed"]]);
    expect(provider.store.query.state.get().window.size).toBe(25);
    expect(navigation.read().toString()).toBe("status=failed&page=1&size=25");
  });
});

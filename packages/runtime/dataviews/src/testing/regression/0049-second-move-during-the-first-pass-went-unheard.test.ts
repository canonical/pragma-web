/**
 * Regression: every move provoked while an observation's first pass runs is
 * heard.
 *
 * Before the fix, the first pass read the location again once, after its
 * own adoption. A listener that moved the location a second time, woken by
 * that reading's adoption, went unheard: its spelling was awaited as the
 * loop's own echo, and the host stayed on the query before it.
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

describe("regression 0049 — a second move during the first pass went unheard", () => {
  it("reads each move a listener makes while the pass adopts", () => {
    const navigation = createMemoryNavigation({ params: "status=running" });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
    });
    // Moved while nothing observed, so the first pass adopts.
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "replace",
      keepsQuery: false,
    });
    // The first move already canonical, the second respelled when read.
    const moves = ["page=1&size=25", "size=10"];
    readProviderHost(provider).state.subscribe(() => {
      const next = moves.shift();
      if (next !== undefined) {
        navigation.navigate(new URLSearchParams(next), {
          history: "replace",
          keepsQuery: false,
        });
      }
    });
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().window.size).toBe(10);
    expect(navigation.read().toString()).toBe("page=1&size=10");
  });
});

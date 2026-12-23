/**
 * Regression: a move made while an observation's first pass runs is heard.
 *
 * Before the fix, the location loop subscribed after its first pass and
 * awaited the location's spelling at that moment as its own echo. A listener
 * woken by the pass's adoption that moved the location then went unheard:
 * the host stayed on the old query while the location carried another.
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

describe("regression 0047 — a move during the first pass went unheard", () => {
  it("reads a move a listener makes while the first pass adopts", () => {
    const navigation = createMemoryNavigation({ params: "status=running" });
    const provider = createDataViewsProvider({
      collection,
      source: createSource(),
      navigation,
    });
    // Moved while nothing observed, so the first pass adopts.
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "replace",
      keepsQuery: false,
    });
    let moved = false;
    readProviderHost(provider).state.subscribe(() => {
      if (!moved) {
        moved = true;
        navigation.navigate(new URLSearchParams("size=25"), {
          history: "replace",
          keepsQuery: false,
        });
      }
    });
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    expect(provider.store.query.state.get().window.size).toBe(25);
    expect(navigation.read().toString()).toBe("page=1&size=25");
  });

  it("reads a later return to the pass's own respelling as a move", () => {
    const navigation = createMemoryNavigation({ params: "status=running" });
    const provider = createDataViewsProvider({
      collection,
      source: createSource(),
      navigation,
    });
    // Moved while nothing observed, so the first pass adopts and respells.
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "replace",
      keepsQuery: false,
    });
    let moved = false;
    readProviderHost(provider).state.subscribe(() => {
      if (!moved) {
        moved = true;
        navigation.navigate(new URLSearchParams("page=1&size=25"), {
          history: "replace",
          keepsQuery: false,
        });
      }
    });
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().window.size).toBe(25);
    navigation.navigate(new URLSearchParams("status=failed&page=1&size=50"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(provider.store.query.state.get().window.size).toBe(50);
    expect(
      provider.store.query.state
        .get()
        .slice.filter.map(({ operands }) => operands),
    ).toEqual([["failed"]]);
  });
});

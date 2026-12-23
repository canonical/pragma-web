/**
 * Regression: a reset replayed after the location moved keeps the refused
 * clause the move brought.
 *
 * Before the fix, a reset a listener issued during an observation's first
 * pass was written afterwards with the host's current query and the reset's
 * cause. When a later listener had moved the location over the reset, the
 * replay respelled that query whole: the reader's refused clause vanished
 * from the location and from the report.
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

describe("regression 0054 — a replayed reset erased a later refused clause", () => {
  it("writes the move over the reset, keeping the refused clause", () => {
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
    const steps = [
      () => provider.store.reset(),
      () =>
        navigation.navigate(new URLSearchParams("status=melted&size=25"), {
          history: "replace",
          keepsQuery: false,
        }),
    ];
    readProviderHost(provider).state.subscribe(() => {
      steps.shift()?.();
    });
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().window.size).toBe(25);
    expect(navigation.read().get("status")).toBe("melted");
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["status"]);
  });
});

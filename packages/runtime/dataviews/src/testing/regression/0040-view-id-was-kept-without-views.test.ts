/**
 * Regression: a provider keeping no views stands on no view.
 *
 * Before the fix, a view id the URL or a snapshot carried was taken up by a
 * provider given no views. Nothing could ever leave that view: every write
 * and every destination spelled it, and each snapshot handed it on.
 *
 * The snapshot a provider starts from is now its `initialState`, which
 * carries the query alone; the case holds for it as it did.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

const capabilities = declare({ filter: { status: ["isAny"] } });

/** Whether a snapshot's query names an open view. */
const isNamingView = (query: string | undefined) =>
  new URLSearchParams(query).has("view");

describe("regression 0040 — a view id was kept without views", () => {
  it("reads no view from the location, and spells the id out of it", () => {
    const { navigation } = createRecordingNavigation({
      params: "view=x&status=failed",
    });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({ capabilities, answer: answerWith([]) })
        .source,
      navigation,
    });
    expect(isNamingView(provider.store.readSnapshot().query)).toBe(false);
    observeUntilFinished(provider);
    expect(navigation.read().has("view")).toBe(false);
    navigation.navigate(new URLSearchParams("view=y&status=failed"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(navigation.read().has("view")).toBe(false);
    expect(isNamingView(provider.store.readSnapshot().query)).toBe(false);
  });

  it("reads no view from an initial state", () => {
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({ capabilities }).source,
      initialState: { query: "view=x&status=failed" },
    });
    expect(isNamingView(provider.store.readSnapshot().query)).toBe(false);
  });
});

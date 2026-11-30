/**
 * Regression: a reset respells a location carrying a refused clause.
 *
 * Before the fix, a transition was read as moving the open view alone
 * whenever its query matched what the location decoded to. A reset over a
 * location carrying a refused clause returns to the empty query, which that
 * location decodes to as well: the reset wrote nothing, and the refused
 * clause and its report stayed.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createStandInViewStore,
  declare,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createMemoryNavigation } from "../../lib/navigation/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import { createSavedViews } from "../../lib/views/index.js";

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

describe("regression 0046 — a reset kept a refused clause", () => {
  it("respells the location and clears the report", () => {
    const navigation = createMemoryNavigation({ params: "status=melted" });
    const provider = createDataViewsProvider({
      collection,
      source: createSource(),
      navigation,
    });
    observeUntilFinished(provider);
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["status"]);
    provider.store.reset();
    expect(navigation.read().has("status")).toBe(false);
    expect(provider.store.query.state.get().refused).toEqual([]);
  });

  it("respells a location naming a view the reset closes", () => {
    const navigation = createMemoryNavigation({
      params: "view=x&status=melted",
    });
    const provider = createDataViewsProvider({
      collection,
      source: createSource(),
      navigation,
      // The listing still loading: the view stays named.
      views: createSavedViews(
        createStandInViewStore({ list: () => new Promise(() => {}) }),
      ),
    });
    observeUntilFinished(provider);
    expect(
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    ).toEqual(["status"]);
    provider.store.reset();
    expect(navigation.read().toString()).toBe("page=1&size=50");
    expect(provider.store.query.state.get().refused).toEqual([]);
  });
});

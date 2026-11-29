/**
 * Regression: an arrangement drawn under a view is not restored beneath
 * another.
 *
 * Before the fix, a snapshot's arrangement drawn under an open view was
 * restored beneath the presentation whatever view the provider stood on.
 * Restored where the location carried a query and no view, or into a
 * provider keeping no views, nothing ever showed a view to let it go: the
 * view's hidden column stayed hidden for the session, and the next snapshot
 * handed it on.
 *
 * Restated: the snapshot a provider starts from is now its `initialState`,
 * which carries the query alone, so nothing is restored beneath any view,
 * and the snapshot a provider hands on carries no arrangement either.
 */

import { describe, expect, it } from "vitest";
import {
  createManualSource,
  createStandInViewStore,
  declare,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createMemoryNavigation } from "../../lib/navigation/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import { createSavedViews } from "../../lib/views/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "status", kind: "choices", options: ["failed"] }],
});

const initialState = { query: "view=x&status=failed" };

describe("regression 0033 — an arrangement was restored beneath another view", () => {
  it("restores none where the location stands on no view, and hands none on", () => {
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
      }).source,
      navigation: createMemoryNavigation({ params: "status=failed" }),
      views: createSavedViews(createStandInViewStore()),
      initialState,
    });
    expect(provider.store.preferences.state.get().presentation).toEqual({});
    expect(provider.store.readSnapshot()).toEqual({
      query: "status=failed&page=1&size=50",
    });
  });

  it("restores none into a provider that keeps no views", () => {
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
      }).source,
      initialState,
    });
    expect(provider.store.preferences.state.get().presentation).toEqual({});
  });
});

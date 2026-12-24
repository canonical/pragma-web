import { describe, expect, it } from "vitest";
import {
  createRefreshingSource,
  createStoryProvider,
} from "../../../../../testing/index.js";
import readAnsweredFacets from "./readAnsweredFacets.js";

describe("readAnsweredFacets", () => {
  it("reads the facets that answer the applied filter, and none computed for another", () => {
    const { observe, store } = createStoryProvider({
      source: createRefreshingSource,
      facets: ["status"],
    });
    const stop = observe();
    const read = () =>
      readAnsweredFacets(store.query.state.get(), store.result.state.get());
    expect(read()?.status?.kind).toBe("values");

    // A new ordering keeps the facets: they answer the same restriction.
    store.query.setSort([{ field: "name", direction: "desc" }]);
    expect(read()?.status?.kind).toBe("values");

    store.query.setSearch("birch");
    expect(read()).toBeNull();
    stop();
  });
});

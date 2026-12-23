import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { describe, expect, it, onTestFinished } from "vitest";
import createQuickFilterProvider from "./createQuickFilterProvider.js";
import { quickHostCollection, quickHosts } from "./fixtures.js";

describe("createQuickFilterProvider", () => {
  it("answers at once with the twelve hosts", () => {
    const provider = createQuickFilterProvider();
    onTestFinished(provider.observe());
    expect(provider.collection).toBe(quickHostCollection);
    expect(provider.store.result.state.get().rows.ids).toHaveLength(12);
    expect(quickHosts.filter((host) => host.owner !== undefined)).toHaveLength(
      4,
    );
  });

  it("starts on a query, at a location, counting the fields asked for", () => {
    const provider = createQuickFilterProvider({
      query: "status=ready",
      navigation: createRecordingNavigation({ href: "/machines?status=ready" })
        .navigation,
      facets: ["status"],
    });
    onTestFinished(provider.observe());
    expect(provider.store.result.state.get().rows.ids).toEqual([
      "h2",
      "h6",
      "h10",
    ]);
    expect(
      provider.store.result.state.get().outcome.facets?.["status"],
    ).toBeDefined();
    const { slice, window } = provider.store.query.state.get();
    expect(provider.store.query.spellHref({ slice, window })).toContain(
      "status=ready",
    );
  });
});

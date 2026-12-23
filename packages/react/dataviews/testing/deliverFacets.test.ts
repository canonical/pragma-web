import { buildMachine } from "@canonical/dataviews-core/testing";
import { describe, expect, it, onTestFinished } from "vitest";
import createFacetedManual from "./createFacetedManual.js";
import deliverFacets from "./deliverFacets.js";

describe("deliverFacets", () => {
  it("answers the latest request with one machine and the given facets", () => {
    const { provider, source } = createFacetedManual();
    onTestFinished(provider.observe());
    const facets = {
      status: {
        kind: "values",
        values: [{ value: "failed", count: { kind: "exact", value: 3 } }],
      },
      cores: { kind: "range", min: 1, max: 8 },
    } as const;
    deliverFacets(source, facets);
    const { outcome } = provider.store.result.state.get();
    expect(outcome.rows).toEqual([buildMachine("m-1", "alpha")]);
    expect(outcome.facets).toEqual(facets);
  });
});

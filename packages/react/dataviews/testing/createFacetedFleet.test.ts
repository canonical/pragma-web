import { describe, expect, it, onTestFinished } from "vitest";
import createFacetedFleet from "./createFacetedFleet.js";

describe("createFacetedFleet", () => {
  it("answers a fleet of twelve, with the status and cores facets", () => {
    const provider = createFacetedFleet();
    onTestFinished(provider.observe());
    const { outcome } = provider.store.result.state.get();
    expect(outcome.rows).toHaveLength(12);
    expect(Object.keys(outcome.facets ?? {}).sort()).toEqual([
      "cores",
      "status",
    ]);
  });

  it("stands on the location and the query it is given", () => {
    const located = createFacetedFleet({
      count: 3,
      href: "/machines?status=failed",
      facets: ["status"],
    });
    expect(located.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    const started = createFacetedFleet({ query: "status=running" });
    expect(started.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["running"] },
    ]);
  });
});

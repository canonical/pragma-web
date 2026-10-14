import { describe, expect, it } from "vitest";
import { ACTIVITY_PAGE } from "./activities.js";
import pageOfActivities from "./pageOfActivities.js";

describe("pageOfActivities", () => {
  it("answers the rows it was given, counted exactly", () => {
    const page = pageOfActivities(ACTIVITY_PAGE);
    expect(page.rows).toEqual(ACTIVITY_PAGE);
    expect(page.counts.matched).toEqual({ kind: "exact", value: 5 });
  });

  it("counts the actor and kind each value holds as its facet", () => {
    const page = pageOfActivities(ACTIVITY_PAGE);
    const actor = page.facets?.["actor"];
    expect(actor?.kind).toBe("values");
    expect(
      actor?.kind === "values"
        ? actor.values.map(({ value, count }) => [value, count])
        : [],
    ).toEqual([
      ["jane", { kind: "exact", value: 3 }],
      ["john", { kind: "exact", value: 2 }],
    ]);
  });
});

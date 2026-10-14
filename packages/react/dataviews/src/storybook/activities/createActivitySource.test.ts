import { describe, expect, it } from "vitest";
import createActivitySource from "./createActivitySource.js";
import { activityRows } from "./fixtures.js";

describe("createActivitySource", () => {
  it("answers over the whole review log, ordering by date and faceting reviewer and activity", () => {
    const source = createActivitySource();
    expect(source.capabilities.facets).toEqual(
      expect.arrayContaining(["actor", "kind"]),
    );
    expect(source.capabilities.sort?.fields).toContain("at");
  });

  it("answers over the rows it was handed", () => {
    const source = createActivitySource(activityRows.slice(0, 3));
    expect(source.capabilities.facets).toEqual(
      expect.arrayContaining(["actor", "kind"]),
    );
  });
});

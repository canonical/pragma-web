import { describe, expect, it } from "vitest";
import buildCountedPage from "./buildCountedPage.js";

describe("buildCountedPage", () => {
  it("counts the records, and the pools it is given", () => {
    expect(buildCountedPage(3)).toMatchObject({
      rows: [],
      counts: { matched: { kind: "exact", value: 3 } },
      facets: {},
    });
    expect(buildCountedPage(1, ["gpu"]).facets).toEqual({
      pool: {
        kind: "values",
        values: [{ value: "gpu", count: { kind: "exact", value: 1 } }],
      },
    });
  });
});

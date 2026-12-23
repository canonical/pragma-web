import { describe, expect, it } from "vitest";
import { MACHINES } from "../cases/fixtures.js";
import buildDelivery from "./buildDelivery.js";

describe("buildDelivery", () => {
  it("delivers the named rows with their counts, facets and next token", () => {
    const moved = { id: "m-1", name: "alpha", status: "failed" };
    expect(
      buildDelivery(
        {
          rows: ["m-2", moved],
          total: 5,
          facets: { status: { failed: 3 } },
          next: "c:m2",
        },
        MACHINES,
      ),
    ).toMatchObject({
      status: "succeeded",
      page: {
        rows: [{ id: "m-2", name: "beta" }, moved],
        counts: { matched: { kind: "exact", value: 5 } },
        facets: {
          status: {
            kind: "values",
            values: [{ value: "failed", count: { kind: "exact", value: 3 } }],
          },
        },
        cursors: { next: "c:m2", previous: null },
      },
    });
  });

  it("delivers a lower bound where the source knows no more", () => {
    expect(
      buildDelivery({ rows: [], total: { atLeast: 7 } }, MACHINES),
    ).toMatchObject({
      page: {
        counts: { matched: { kind: "at-least", value: 7 } },
        cursors: null,
      },
    });
  });

  it("delivers a failure with its reason, and a denial with none", () => {
    expect(buildDelivery({ failed: "offline" }, MACHINES)).toMatchObject({
      status: "failed",
      failure: { reason: "offline" },
    });
    expect(buildDelivery({ forbidden: true }, MACHINES)).toEqual({
      status: "forbidden",
      cause: null,
    });
  });
});

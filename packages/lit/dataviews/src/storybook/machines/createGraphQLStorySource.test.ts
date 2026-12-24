import { DEFAULT_WINDOW, EMPTY_SLICE } from "@canonical/dataviews-core";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import createGraphQLStorySource from "./createGraphQLStorySource.js";

/** The request every case executes: the first page of everything. */
const request = {
  requestId: "r-1",
  slice: EMPTY_SLICE,
  window: DEFAULT_WINDOW,
  facets: [],
  refresh: false,
};

describe("createGraphQLStorySource", () => {
  it("delivers what its scenario's endpoint answers", async () => {
    const fetches = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({
        data: {
          machines: {
            totalCount: null,
            facets: {},
            pageInfo: { endCursor: null, hasNextPage: false },
            edges: [],
          },
        },
      }),
    );
    onTestFinished(() => fetches.mockRestore());
    const deliver = vi.fn();
    onTestFinished(createGraphQLStorySource("live").execute(request, deliver));
    await vi.waitFor(() =>
      expect(deliver).toHaveBeenCalledWith(
        expect.objectContaining({ status: "succeeded" }),
      ),
    );
    expect(String(fetches.mock.calls.at(0)?.at(0))).toContain("/graphql/live");
  });

  it("fails at once, without a retry", async () => {
    const fetches = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({}, { status: 503 }));
    onTestFinished(() => fetches.mockRestore());
    const deliver = vi.fn();
    onTestFinished(createGraphQLStorySource("down").execute(request, deliver));
    await vi.waitFor(() =>
      expect(deliver).toHaveBeenCalledWith(
        expect.objectContaining({ status: "failed" }),
      ),
    );
    expect(fetches).toHaveBeenCalledOnce();
  });
});

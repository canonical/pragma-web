import { DEFAULT_WINDOW, EMPTY_SLICE } from "@canonical/dataviews-core";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import createRestStorySource from "./createRestStorySource.js";

/** The request every case executes: the first page of everything. */
const request = {
  requestId: "r-1",
  slice: EMPTY_SLICE,
  window: DEFAULT_WINDOW,
  facets: [],
  refresh: false,
};

describe("createRestStorySource", () => {
  it("delivers what its scenario's endpoint answers", async () => {
    const fetches = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({ items: [], matched: 0, facets: {} }),
      );
    onTestFinished(() => fetches.mockRestore());
    const deliver = vi.fn();
    onTestFinished(createRestStorySource("live").execute(request, deliver));
    await vi.waitFor(() =>
      expect(deliver).toHaveBeenCalledWith(
        expect.objectContaining({ status: "succeeded" }),
      ),
    );
    expect(String(fetches.mock.calls.at(0)?.at(0))).toContain(
      "/api/live/machines",
    );
  });

  it("fails at once, without a retry", async () => {
    const fetches = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({}, { status: 503 }));
    onTestFinished(() => fetches.mockRestore());
    const deliver = vi.fn();
    onTestFinished(createRestStorySource("down").execute(request, deliver));
    await vi.waitFor(() =>
      expect(deliver).toHaveBeenCalledWith(
        expect.objectContaining({ status: "failed" }),
      ),
    );
    expect(fetches).toHaveBeenCalledOnce();
  });
});

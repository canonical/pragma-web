import type { SourceRequest } from "@canonical/dataviews-core";
import { describe, expect, it, vi } from "vitest";
import createFailingActivitySource from "./createFailingActivitySource.js";

describe("createFailingActivitySource", () => {
  it("fails every request, saying the review log could not be reached", () => {
    const source = createFailingActivitySource();
    const deliver = vi.fn();
    source.execute({} as SourceRequest, deliver);
    expect(deliver).toHaveBeenCalledWith({
      status: "failed",
      failure: {
        reason: "the review log could not be reached",
        cause: null,
        transient: null,
      },
    });
  });
});

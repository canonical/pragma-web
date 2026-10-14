import type { SourceRequest } from "@canonical/dataviews-core";
import { describe, expect, it, vi } from "vitest";
import createPendingActivitySource from "./createPendingActivitySource.js";

describe("createPendingActivitySource", () => {
  it("never answers a request", () => {
    const source = createPendingActivitySource();
    const deliver = vi.fn();
    source.execute({} as SourceRequest, deliver);
    expect(deliver).not.toHaveBeenCalled();
  });
});

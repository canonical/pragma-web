import { describe, expect, it } from "vitest";
import {
  CHART_FACETS,
  CLEAR_DELAY_MS,
  COALESCE_DELAY_MS,
  MOCK_API_ORIGIN,
} from "./constants.js";

describe("constants", () => {
  it("names the status and the cores", () => {
    expect(CHART_FACETS).toEqual(["status", "cores"]);
  });

  it("addresses the mock API on the local host", () => {
    expect(MOCK_API_ORIGIN).toBe("http://localhost");
  });

  it("keeps the core announcer's delays, in milliseconds", () => {
    expect([COALESCE_DELAY_MS, CLEAR_DELAY_MS]).toEqual([100, 7000]);
  });
});

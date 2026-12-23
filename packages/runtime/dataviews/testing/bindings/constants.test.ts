import { describe, expect, it } from "vitest";
import { MOCK_API_ORIGIN } from "./constants.js";

describe("constants", () => {
  it("addresses the mock API on the local host", () => {
    expect(MOCK_API_ORIGIN).toBe("http://localhost");
  });
});

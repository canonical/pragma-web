import { describe, expect, it } from "vitest";
import { CLEAR_DELAY_MS, COALESCE_DELAY_MS } from "./constants.js";

describe("constants", () => {
  it("coalesces within a tenth of a second", () => {
    expect(COALESCE_DELAY_MS).toBe(100);
  });

  it("clears after seven seconds", () => {
    expect(CLEAR_DELAY_MS).toBe(7000);
  });
});

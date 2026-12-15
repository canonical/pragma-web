import { describe, expect, it } from "vitest";
import { DEFAULT_EXPANSION_STEP } from "./constants.js";

describe("DEFAULT_EXPANSION_STEP", () => {
  it("reveals four more events each time, as the design states", () => {
    expect(DEFAULT_EXPANSION_STEP).toBe(4);
  });
});

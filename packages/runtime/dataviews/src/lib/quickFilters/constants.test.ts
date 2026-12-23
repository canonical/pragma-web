import { describe, expect, it } from "vitest";
import { SEARCH_PAST } from "./constants.js";

describe("the quick filters' constants", () => {
  it("searches past ten options", () => {
    expect(SEARCH_PAST).toBe(10);
  });
});

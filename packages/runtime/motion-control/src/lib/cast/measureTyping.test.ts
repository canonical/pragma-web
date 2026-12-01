import { describe, expect, it } from "vitest";
import measureTyping from "./measureTyping.js";

describe("measureTyping", () => {
  it("counts the step's own words at the usual speed", () => {
    expect(measureTyping({ text: "fourteen chars" })).toBe(1000);
  });
  it("prefers the given number of characters to the step's words", () => {
    expect(measureTyping({ text: "ab" }, 28)).toBe(2000);
  });
  it("takes the usual length of a line when nothing says how long it is", () => {
    expect(measureTyping({})).toBeCloseTo((12 * 1000) / 14);
  });
  it("follows the step's speed", () => {
    expect(measureTyping({ text: "twenty characters...", cps: 10 })).toBe(2000);
  });
  it("never goes under the time a short word needs", () => {
    expect(measureTyping({ text: "a" })).toBe(400);
  });
});

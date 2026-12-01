import { describe, expect, it } from "vitest";
import measureStep from "./measureStep.js";

describe("measureStep", () => {
  it("gives a frame its hold, or the usual hold", () => {
    expect(measureStep({ frame: "a", hold: 1200 })).toBe(1200);
    expect(measureStep({ frame: "a" })).toBe(900);
  });
  it("adds the typing to a frame that types its line", () => {
    expect(measureStep({ frame: "a", hold: 500, type: true }, 14)).toBe(1500);
  });
  it("gives typing the time of its words", () => {
    expect(measureStep({ do: "type", text: "fourteen chars" })).toBe(1000);
  });
  it("gives any other interaction its ms, or the usual time of its kind", () => {
    expect(measureStep({ do: "slide", ms: 400 })).toBe(400);
    expect(measureStep({ do: "tap" })).toBe(650);
    expect(measureStep({ do: "wait" })).toBe(500);
  });
});

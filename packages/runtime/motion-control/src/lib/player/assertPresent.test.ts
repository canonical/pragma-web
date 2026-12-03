import { describe, expect, it } from "vitest";
import assertPresent from "./assertPresent.js";

describe("assertPresent", () => {
  it("gives back what is there, even when it is falsy", () => {
    expect(assertPresent(0, "a number")).toBe(0);
    expect(assertPresent("", "a word")).toBe("");
  });
  it("throws, naming what is missing", () => {
    expect(() => assertPresent(undefined, "the screen")).toThrow(
      "motion: the screen is missing.",
    );
    expect(() => assertPresent(null, "the screen")).toThrow(
      "motion: the screen is missing.",
    );
  });
});

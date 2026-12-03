import { describe, expect, it } from "vitest";
import measureScene from "./measureScene.js";

describe("measureScene", () => {
  it("adds up the steps", () => {
    expect(
      measureScene({
        steps: [{ frame: "a", hold: 1000 }, { do: "tap" }, { frame: "b" }],
      }),
    ).toBe(2550);
  });
  it("is nothing for no steps", () => {
    expect(measureScene({ steps: [] })).toBe(0);
  });
});

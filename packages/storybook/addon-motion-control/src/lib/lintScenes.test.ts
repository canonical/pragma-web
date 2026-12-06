import { describe, expect, it } from "vitest";
import { BROKEN, TURN_OFF, TURN_ON } from "../testing/fixtures.js";
import makeReport from "../testing/makeReport.js";
import lintScenes from "./lintScenes.js";

describe("lintScenes", () => {
  it("counts the scenes and their length when nothing is wrong", () => {
    expect(
      lintScenes([makeReport(TURN_ON), makeReport(TURN_OFF)]).at(-1),
    ).toMatch(/^2 scenes, [\d.]+ s in all: 0 errors, \d+ warnings$/);
  });
  it("names a frame the page does not have, checking against every scene's frames", () => {
    const lines = lintScenes([makeReport(TURN_ON), makeReport(BROKEN)]);
    expect(lines.some((line) => /^error .*settings\.gone/.test(line))).toBe(
      true,
    );
    expect(lines.at(-1)).toMatch(/^2 scenes: 1 errors, \d+ warnings$/);
  });
  it("names an id used twice", () => {
    expect(lintScenes([makeReport(TURN_ON), makeReport(TURN_ON)])).toContain(
      "error    scene turn-on: this id is used twice.",
    );
  });
});

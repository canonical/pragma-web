import { describe, expect, it } from "vitest";
import { BROKEN, TURN_OFF, TURN_ON } from "../testing/fixtures.js";
import makeReport from "../testing/makeReport.js";
import lintScenes from "./lintScenes.js";

describe("lintScenes", () => {
  it("counts the scenes and their length when nothing is wrong", () => {
    const lint = lintScenes([makeReport(TURN_ON), makeReport(TURN_OFF)]);
    expect(lint.lines.at(-1)).toMatch(
      /^2 scenes, [\d.]+ s in all: 0 errors, \d+ warnings$/,
    );
    expect(lint.errors).toBe(0);
  });
  it("names a frame the page does not have", () => {
    const lint = lintScenes([makeReport(TURN_ON), makeReport(BROKEN)]);
    expect(
      lint.lines.some((line) => /^error .*settings\.gone/.test(line)),
    ).toBe(true);
    expect(lint.lines.at(-1)).toMatch(/^2 scenes: 1 errors, \d+ warnings$/);
    expect(lint.errors).toBe(1);
  });
  it("checks each scene against its own frames, not those of the other scenes", () => {
    const lint = lintScenes([
      makeReport(TURN_ON, { frames: ["settings.off", "settings.on"] }),
      makeReport(TURN_OFF, { id: "other", frames: ["settings.on"] }),
    ]);
    expect(lint.lines).toContain(
      "error    scene turn-off, step 3: no frame is named settings.off.",
    );
    expect(lint.errors).toBe(1);
  });
  it("counts two uses of one cast once, and prints what both find once", () => {
    const lint = lintScenes([
      makeReport(TURN_OFF),
      makeReport(TURN_OFF, { id: "again" }),
    ]);
    expect(lint.lines.at(-1)).toMatch(/^1 scenes, /);
    expect(lint.lines.filter((line) => /no captions/.test(line))).toHaveLength(
      1,
    );
  });
  it("names an id that two casts share", () => {
    expect(
      lintScenes([
        makeReport(TURN_ON),
        makeReport({ ...TURN_ON, title: "Another" }, { id: "again" }),
      ]).lines,
    ).toContain("error    scene turn-on: this id is used twice.");
  });
});

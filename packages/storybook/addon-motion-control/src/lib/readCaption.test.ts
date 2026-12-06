import { describe, expect, it } from "vitest";
import { TURN_ON } from "../testing/fixtures.js";
import makeReport from "../testing/makeReport.js";
import readCaption from "./readCaption.js";

const REPORT = makeReport(TURN_ON);

describe("readCaption", () => {
  it("names the frame in view by its name and its code, counts the steps and reads the caption's words", () => {
    expect(readCaption(REPORT, { index: 0, progress: 0 })).toEqual({
      code: "S1",
      name: "settings.off",
      count: "01 / 04",
      say: "Notifications are off.",
      pattern: "",
      patternOpacity: 0,
    });
  });
  it("names an interaction while it happens, over the frame it happens on", () => {
    expect(readCaption(REPORT, { index: 1, progress: 0.5 })).toMatchObject({
      name: "settings.off",
      say: "A tap on the switch.",
      pattern: "Tap",
      patternOpacity: 1,
    });
  });
  it("names the chapter in place of the count, and keeps the words of the last step that had any", () => {
    expect(readCaption(REPORT, { index: 3, progress: 0 })).toMatchObject({
      code: "S2",
      name: "settings.on",
      count: "Done",
      say: "Notifications are on.",
    });
  });
  it("leaves the code out for a frame that has none", () => {
    expect(
      readCaption({ ...REPORT, codes: {} }, { index: 0, progress: 0 }).code,
    ).toBe("");
  });
});

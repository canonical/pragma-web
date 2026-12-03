import { describe, expect, it } from "vitest";
import checkCasts from "./checkCasts.js";

const scene = (id: string) => ({
  id,
  title: "Adding",
  steps: [
    { frame: "a", hold: 1000, say: "At rest." },
    { do: "tap", on: ".line" },
    { frame: "b", hold: 1500 },
  ],
});

describe("checkCasts", () => {
  it("passes sound scenes", () => {
    expect(checkCasts([scene("add"), scene("remove")], ["a", "b"])).toEqual({
      errors: [],
      warnings: [],
    });
  });
  it("refuses what is not a list", () => {
    expect(checkCasts({ scenes: [] })).toEqual({
      errors: ["The casts must be a list of scenes."],
      warnings: [],
    });
  });
  it("gathers what each scene raises", () => {
    expect(checkCasts([scene("add"), scene("remove")], ["a"]).errors).toEqual([
      "scene add, step 3: no frame is named b.",
      "scene remove, step 3: no frame is named b.",
    ]);
  });
  it("leaves frame names alone when none are given", () => {
    expect(checkCasts([scene("add")]).errors).toEqual([]);
  });
  it("refuses an id used twice", () => {
    expect(checkCasts([scene("add"), scene("add")]).errors).toEqual([
      "scene add: this id is used twice.",
    ]);
  });
  it("does not count scenes without an id as the same scene", () => {
    expect(checkCasts([null, null]).errors).toEqual([
      "scene #1: is not an object.",
      "scene #2: is not an object.",
    ]);
  });
});

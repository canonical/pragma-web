import { describe, expect, it } from "vitest";
import checkScene from "./checkScene.js";

const sound = {
  id: "add",
  title: "Adding",
  steps: [
    { frame: "a", hold: 1000, say: "At rest." },
    { do: "tap", on: ".line" },
    { frame: "b", hold: 1500 },
  ],
};

describe("checkScene", () => {
  it("passes a sound scene", () => {
    expect(checkScene(sound, 1, new Set(["a", "b"]))).toEqual({
      errors: [],
      warnings: [],
    });
    expect(
      checkScene(
        { ...sound, about: { kind: "journey", name: "first board" } },
        1,
      ).errors,
    ).toEqual([]);
  });
  it("refuses what is not an object", () => {
    expect(checkScene("add", 3).errors).toEqual([
      "scene #3: is not an object.",
    ]);
  });
  it("refuses an id that is not a slug, naming the scene by its place", () => {
    expect(checkScene({ ...sound, id: "Add It" }, 1).errors).toEqual([
      "scene Add It: id must be lower-case letters, digits and hyphens, starting with a letter.",
    ]);
    expect(checkScene({ ...sound, id: undefined }, 2).errors.at(0)).toMatch(
      /^scene #2: id must/,
    );
    expect(checkScene({ ...sound, id: "" }, 2).errors.at(0)).toMatch(
      /^scene #2: id must/,
    );
  });
  it("refuses a scene with no title", () => {
    expect(checkScene({ ...sound, title: "" }, 1).errors).toEqual([
      "scene add: has no title.",
    ]);
  });
  it("refuses an about that lacks a kind or a name", () => {
    expect(
      checkScene({ ...sound, about: { kind: "journey" } }, 1).errors,
    ).toEqual(["scene add: about needs a kind and a name."]);
    expect(checkScene({ ...sound, about: "journey" }, 1).errors).toHaveLength(
      1,
    );
  });
  it("refuses a scene with no steps", () => {
    expect(checkScene({ ...sound, steps: [] }, 1).errors).toEqual([
      "scene add: has no steps.",
    ]);
    expect(checkScene({ ...sound, steps: "none" }, 1).errors).toEqual([
      "scene add: has no steps.",
    ]);
  });
  it("refuses a scene that does not start on a frame", () => {
    expect(
      checkScene({ ...sound, steps: [{ do: "wait" }, { frame: "a" }] }, 1)
        .errors,
    ).toEqual(["scene add: the first step must show a frame."]);
    expect(checkScene({ ...sound, steps: [null] }, 1).errors.at(0)).toBe(
      "scene add: the first step must show a frame.",
    );
  });
  it("gathers what each step raises, naming the step", () => {
    const found = checkScene(
      {
        ...sound,
        steps: [{ frame: "a", say: "x" }, { do: "tap" }, { frame: "zz" }],
      },
      1,
      new Set(["a"]),
    );
    expect(found.errors).toEqual(["scene add, step 3: no frame is named zz."]);
    expect(found.warnings).toEqual([
      "scene add, step 2: tap has no target (on), so it lands in the middle of the screen.",
    ]);
  });
  it("questions a scene with no captions", () => {
    const steps = sound.steps.map(({ say, ...rest }: { say?: string }) => rest);
    expect(checkScene({ ...sound, steps }, 1).warnings).toEqual([
      "scene add: has no captions.",
    ]);
  });
  it("questions a length far from what its kind is meant to last", () => {
    expect(
      checkScene({ ...sound, steps: [{ frame: "a", hold: 500, say: "x" }] }, 1)
        .warnings,
    ).toEqual([
      "scene add: lasts about 0.5 s; a scene is meant to last 2 to 10 s.",
    ]);
    expect(
      checkScene(
        { ...sound, steps: [{ frame: "a", hold: 12000, say: "x" }] },
        1,
      ).warnings,
    ).toHaveLength(1);
  });
  it("holds a clip to a clip's length and asks for its chapters", () => {
    expect(checkScene({ ...sound, clip: true }, 1).warnings).toEqual([
      "scene add: lasts about 3.1 s; a clip is meant to last 20 to 30 s.",
      "scene add: a clip should name its chapters.",
    ]);
    expect(
      checkScene(
        {
          ...sound,
          clip: true,
          steps: [{ frame: "a", hold: 21000, say: "x", chapter: "One" }],
        },
        1,
      ).warnings,
    ).toEqual([]);
  });
});

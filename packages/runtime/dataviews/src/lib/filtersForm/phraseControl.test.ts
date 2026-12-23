import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import phraseControl from "./phraseControl.js";

describe("phraseControl", () => {
  it("names a control by its operator, a bound by its own words, presence by the field", () => {
    const scene = createFiltersScene({ field: "Name", kind: "text" });
    expect(
      (
        [
          "isAny",
          "isNone",
          "gte",
          "lte",
          "is",
          "isNot",
          "contains",
          "notContains",
          "startsWith",
          "endsWith",
          "isSet",
        ] as const
      ).map((operator) => phraseControl(scene, operator)),
    ).toEqual([
      "Name is any of",
      "Name is none of",
      "Name from",
      "Name to",
      "Name is",
      "Name is not",
      "Name contains",
      "Name does not contain",
      "Name starts with",
      "Name ends with",
      "Name",
    ]);
  });

  it("adds the unit a number is read in", () => {
    const scene = createFiltersScene({
      field: "memory",
      kind: "number",
      units: { base: "MiB", display: [{ symbol: "MiB", factor: 1 }] },
    });
    expect(phraseControl(scene, "gte")).toBe("memory from (MiB)");
  });
});

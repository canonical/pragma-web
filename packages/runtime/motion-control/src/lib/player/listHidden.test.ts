import { describe, expect, it } from "vitest";
import listHidden from "./listHidden.js";

describe("listHidden", () => {
  it("hides nothing when a page asks for nothing, or asks for a section whole", () => {
    expect(listHidden()).toEqual([]);
    expect(listHidden({})).toEqual([]);
    expect(listHidden({ title: true, caption: {}, timeline: true })).toEqual(
      [],
    );
  });
  it("hides a section whole when it is refused", () => {
    expect(listHidden({ caption: false })).toEqual(["mo-no-caption"]);
    expect(listHidden({ title: false, timeline: false })).toEqual([
      "mo-no-title",
      "mo-no-timeline",
    ]);
  });
  it("hides the parts of a section that are refused, and only those", () => {
    expect(
      listHidden({
        title: { kind: false, about: true },
        caption: { code: false, interaction: false },
        timeline: { speed: false, time: false, steps: true },
      }),
    ).toEqual([
      "mo-no-kind",
      "mo-no-code",
      "mo-no-interaction",
      "mo-no-speed",
      "mo-no-time",
    ]);
  });
  it("knows every part of every section", () => {
    expect(
      listHidden({
        title: { kind: false, about: false, menu: false },
        caption: {
          code: false,
          frame: false,
          interaction: false,
          count: false,
          words: false,
        },
        timeline: { steps: false, bar: false, speed: false, time: false },
      }),
    ).toHaveLength(12);
  });
});

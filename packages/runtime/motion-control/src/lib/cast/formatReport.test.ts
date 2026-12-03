import { describe, expect, it } from "vitest";
import formatReport from "./formatReport.js";

const casts = [
  { id: "add", title: "Adding", steps: [{ frame: "a", hold: 3000 }] },
  { id: "odd" },
];

describe("formatReport", () => {
  it("counts scenes and seconds when nothing is wrong", () => {
    expect(formatReport(casts, { errors: [], warnings: [] }, true)).toEqual([
      "2 scenes, 3.0 s in all: 0 errors, 0 warnings",
    ]);
  });
  it("lists warnings, then errors, and leaves the seconds out when there are errors", () => {
    expect(
      formatReport(casts, { errors: ["e"], warnings: ["w"] }, true),
    ).toEqual(["warning  w", "error    e", "2 scenes: 1 errors, 1 warnings"]);
  });
  it("says when frame names were not checked", () => {
    expect(
      formatReport(casts, { errors: [], warnings: [] }, false).at(-1),
    ).toBe(
      "2 scenes, 3.0 s in all: 0 errors, 0 warnings (frame names not checked: pass --frames)",
    );
  });
  it("counts nothing for what is not a list", () => {
    expect(
      formatReport(null, { errors: ["e"], warnings: [] }, true).at(-1),
    ).toBe("0 scenes: 1 errors, 0 warnings");
  });
});

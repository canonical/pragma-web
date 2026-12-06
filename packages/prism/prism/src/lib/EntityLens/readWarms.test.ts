import { describe, expect, it } from "vitest";
import readWarms from "./readWarms.js";

const warm = () => Promise.resolve();
const content = () => null;

describe("readWarms", () => {
  it("reads a view's own warm", () => {
    expect(readWarms({ label: "A", content, warm })).toEqual([warm]);
  });

  it("reads nothing from a view without one", () => {
    expect(readWarms({ label: "A", content })).toEqual([]);
  });

  it("reads each section's warm, skipping a section without one", () => {
    expect(
      readWarms({
        label: "A",
        sections: [
          { id: "a", heading: "A", content, warm },
          { id: "b", heading: "B", content },
        ],
      }),
    ).toEqual([warm]);
  });
});

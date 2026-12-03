import { describe, expect, it } from "vitest";
import indentTags from "./indentTags.js";

describe("indentTags", () => {
  it("indents each tag by its depth", () => {
    expect(
      indentTags(
        [
          { kind: "open", name: "g", attributes: [] },
          { kind: "self", name: "path", attributes: [] },
          { kind: "close", name: "g", attributes: [] },
        ],
        1,
      ),
    ).toBe("  <g>\n    <path />\n  </g>");
  });
});

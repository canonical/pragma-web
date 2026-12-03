import { describe, expect, it } from "vitest";
import normalizeTags from "./normalizeTags.js";

describe("normalizeTags", () => {
  it("puts a tag on one line with double-quoted attributes", () => {
    expect(normalizeTags("<path\n  d='M0 0'\n  fill='red' />")).toBe(
      '<path d="M0 0" fill="red"/>',
    );
  });
});

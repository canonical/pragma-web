import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { NARROW_WIDTH_REM, UNCOUNTED } from "./constants.js";

describe("NARROW_WIDTH_REM", () => {
  it("narrows the bar below 37.5rem, the width the stylesheet queries", () => {
    expect(NARROW_WIDTH_REM).toBe(37.5);
    // Path from the file's own URL: jsdom's global URL is not Node's.
    const stylesheet = readFileSync(
      path.join(path.dirname(fileURLToPath(import.meta.url)), "styles.css"),
      "utf8",
    );
    expect(
      stylesheet.match(
        /@container data-views-query-bar \(width < ([\d.]+)rem\)/,
      )?.[1],
    ).toBe(String(NARROW_WIDTH_REM));
  });
});

describe("UNCOUNTED", () => {
  it("is the count nobody has made, and cannot change", () => {
    expect(UNCOUNTED).toEqual({ kind: "unknown" });
    expect(Object.isFrozen(UNCOUNTED)).toBe(true);
  });
});

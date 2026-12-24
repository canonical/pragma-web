import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { NARROW_WIDTH_REM } from "./constants.js";

describe("NARROW_WIDTH_REM", () => {
  it("narrows the bar below 37.5rem, the width the stylesheet queries", () => {
    expect(NARROW_WIDTH_REM).toBe(37.5);
    const stylesheet = readFileSync(
      createRequire(import.meta.url).resolve(
        "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/styles.css",
      ),
      "utf8",
    );
    expect(
      stylesheet.match(
        /@container data-views-query-bar \(width < ([\d.]+)rem\)/,
      )?.[1],
    ).toBe(String(NARROW_WIDTH_REM));
  });
});

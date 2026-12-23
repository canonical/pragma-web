import { describe, expect, it } from "vitest";
import { BAR_NARROW_REM } from "../../../../../runtime/dataviews/testing/keyboard/constants.js";
import { NARROW_WIDTH_REM } from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/constants.js";

describe("the narrow journeys stand on the bar's threshold", () => {
  it("is the bar's own", () => {
    expect(BAR_NARROW_REM).toBe(NARROW_WIDTH_REM);
  });
});

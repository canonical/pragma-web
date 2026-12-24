import { describe, expect, it } from "vitest";
import * as sheets from "./constants.js";

describe("the shared stylesheets", () => {
  it("compiles each sheet once, with the rules of the class it draws", () => {
    expect(sheets.LAYERS.cssText).toContain("@layer");
    expect(sheets.DATA_TABLE.cssText).toContain(".ds.data-table");
    expect(sheets.PAGINATION_BAR.cssText).toContain(
      ".ds.data-table-pagination-bar",
    );
    expect(sheets.BUTTON.cssText).toContain(".ds.button");
    expect(sheets.ANNOUNCER.cssText).toContain(".ds.data-views-announcer");
  });

  it("starts every root with the page's element rules and the modifier classes", () => {
    const base = sheets.BASE.map(({ cssText }) => cssText).join("\n");

    expect(base).toContain("box-sizing");
    expect(base).toContain(".dense");
    expect(base).toContain(".surface");
    expect(base).toContain(".tertiary");
  });
});

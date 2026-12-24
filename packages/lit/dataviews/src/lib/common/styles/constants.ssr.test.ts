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
    // A destructive control's colours come before the shims that read them.
    expect(base.indexOf(".destructive")).toBeGreaterThan(-1);
    expect(base.indexOf(".destructive")).toBeLessThan(
      base.indexOf(".tertiary"),
    );
  });

  it("gives a root's paragraphs and headings the design system's type, as the page's have", () => {
    const base = sheets.BASE.map(({ cssText }) => cssText).join("\n");

    expect(base).toContain("--typography-text-primary-font-size");
    expect(base).toContain("--typography-heading-2-font-size");
    // The engine that lays the type on the baseline grid, without margins.
    expect(base).toContain("margin-block: 0");
  });
});

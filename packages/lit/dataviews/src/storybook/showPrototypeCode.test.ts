import { describe, expect, it } from "vitest";
import showPrototypeCode from "./showPrototypeCode.js";

describe("showPrototypeCode", () => {
  it("imports each prototype from its folder, after the entries, and says that no entry exports it", () => {
    const { code } = showPrototypeCode(["DataViewsCards", "RendererSwitch"], {
      elements: ["DataViews"],
      render: "<ds-data-views-cards></ds-data-views-cards>",
    }).docs.source;
    const lines = code.split("\n");

    expect(lines).toContain('import "./DataViewsCards/index.js";');
    expect(lines).toContain(
      "// A prototype in src/lib/elements/RendererSwitch: no entry of the package exports it.",
    );
    expect(code).not.toContain("@canonical/dataviews-lit/DataViewsCards");
    expect(
      lines.indexOf('import "./RendererSwitch/index.js";'),
    ).toBeGreaterThan(
      lines.indexOf('import "@canonical/dataviews-lit/DataViews";'),
    );
    expect(lines.indexOf('import "./RendererSwitch/index.js";')).toBeLessThan(
      lines.indexOf('import { html } from "lit";'),
    );
  });
});

import { ICON_NAMES } from "@canonical/ds-assets";
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const components = Object.entries(
  import.meta.glob<{ default: Component }>("./*Icon.svelte", { eager: true }),
).map(([path, module]) => [path.slice(2, -".svelte".length), module.default]);

describe("generated icon components", () => {
  it("cover every icon ds-assets ships", () => {
    const names = ICON_NAMES.map(
      (icon) =>
        `${icon
          .split("-")
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join("")}Icon`,
    );
    expect(components.map(([name]) => name).sort()).toEqual(names.sort());
  });

  it.each(components)("%s draws its glyph inline", async (_, Glyph) => {
    const { container } = await render(Glyph as Component);
    const svgElement = container.querySelector("svg.ds.icon");
    const symbolElement = svgElement?.querySelector("symbol");
    const elements = symbolElement?.querySelectorAll("*") ?? [];
    expect(elements.length).toBeGreaterThan(0);
    for (const element of elements) {
      expect(element.namespaceURI).toBe(SVG_NAMESPACE);
    }
    expect(svgElement?.querySelector("use")?.getBBox().width).toBeGreaterThan(
      0,
    );
  });
});

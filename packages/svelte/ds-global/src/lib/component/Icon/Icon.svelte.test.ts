import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Component from "./Icon.svelte";
import { masked, square } from "./test.fixtures.svelte";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** Renders the Icon with the square glyph and returns its root. */
const renderIcon = async (props: Record<string, unknown> = {}) => {
  const { container } = await render(Component, {
    icon: "user",
    children: square,
    ...props,
  });
  const svgElement = container.querySelector("svg");
  if (!svgElement) throw new Error("icon not rendered");
  return svgElement;
};

describe("Icon component", () => {
  describe("glyph", () => {
    it("stamps the content as a symbol and draws it with use", async () => {
      const svg = await renderIcon();
      const symbolElement = svg.querySelector("symbol");
      expect(symbolElement?.querySelector("path")?.namespaceURI).toBe(
        SVG_NAMESPACE,
      );
      expect(svg.querySelector("use")).toHaveAttribute(
        "href",
        `#${symbolElement?.id}`,
      );
    });

    it("draws on first render, with no request", async () => {
      const svg = await renderIcon();
      const box = svg.querySelector("use")?.getBBox();
      expect(box?.width).toBe(14);
      expect(box?.height).toBe(14);
      expect(
        performance
          .getEntriesByType("resource")
          .some(({ name }) => name.includes("/icons/")),
      ).toBe(false);
    });

    it("gives each instance outside a provider its own symbol", async () => {
      const first = await renderIcon();
      const second = await renderIcon();
      const firstId = first.querySelector("symbol")?.id;
      expect(firstId).toMatch(/^\w+-user$/);
      expect(second.querySelector("symbol")?.id).not.toBe(firstId);
    });

    it("passes the symbol id to the content", async () => {
      const svg = await renderIcon({ children: masked });
      const id = svg.querySelector("symbol")?.id;
      expect(svg.querySelector("mask")).toHaveAttribute("id", `${id}-cutout`);
      expect(svg.querySelector("symbol > rect")).toHaveAttribute(
        "mask",
        `url(#${id}-cutout)`,
      );
    });
  });

  describe("accessibility", () => {
    it("renders decoratively by default", async () => {
      const svg = await renderIcon();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).not.toHaveAttribute("role");
      expect(svg).not.toHaveAttribute("aria-label");
    });

    it("exposes a named image when aria-label is provided", async () => {
      await renderIcon({ "aria-label": "User profile" });
      const svg = page.getByRole("img", { name: "User profile" });
      await expect.element(svg).not.toHaveAttribute("aria-hidden");
    });

    it("exposes a named image when aria-labelledby is provided", async () => {
      const svg = await renderIcon({ "aria-labelledby": "label-id" });
      expect(svg).toHaveAttribute("role", "img");
      expect(svg).not.toHaveAttribute("aria-hidden");
    });

    it("treats an empty aria-label as decorative", async () => {
      const svg = await renderIcon({ "aria-label": "" });
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).not.toHaveAttribute("role");
    });

    it("honours an explicit role", async () => {
      await renderIcon({ role: "presentation" });
      const svg = page.getByRole("presentation");
      await expect.element(svg).not.toHaveAttribute("aria-hidden");
    });
  });

  describe("styling", () => {
    it("applies the icon class and a consumer class", async () => {
      const svg = await renderIcon({ class: "test-class" });
      expect(svg).toHaveClass("ds", "icon", "test-class");
    });

    it("sizes itself from the font size", async () => {
      const svg = await renderIcon({ style: "font-size: 32px" });
      const style = getComputedStyle(svg);
      expect(style.width).toBe("32px");
      expect(style.height).toBe("32px");
      expect(style.display).toBe("inline-block");
    });
  });
});

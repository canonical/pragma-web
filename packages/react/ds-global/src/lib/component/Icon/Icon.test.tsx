import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderMasked, square } from "../../../testing/fixtures.js";
import Component from "./Icon.js";
import type { IconProps } from "./types.js";

/**
 * `Icon.mdx` hands `ICON_METADATA` straight to the `IconExplorer` docs block.
 * MDX sits outside every `tsconfig` include, so nothing else would notice if
 * the two shapes drifted apart. This pins the assignment at compile time.
 */
type IconMetadataFitsExplorer =
  typeof import("@canonical/ds-assets")["ICON_METADATA"] extends Readonly<
    Record<string, import("@canonical/storybook-helpers").IconExplorerMetadata>
  >
    ? true
    : never;
const iconMetadataFitsExplorer: IconMetadataFitsExplorer = true;
void iconMetadataFitsExplorer;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** Renders the Icon with the square glyph and returns its root. */
const renderIcon = (props: Partial<IconProps> = {}) => {
  const { container } = render(
    <Component icon="user" {...props}>
      {props.children ?? square}
    </Component>,
  );
  const svg = container.querySelector("svg");
  if (!svg) throw new Error("icon not rendered");
  return svg;
};

describe("Icon component", () => {
  describe("glyph", () => {
    it("stamps the content as a symbol and draws it with use", () => {
      const svg = renderIcon();
      const symbol = svg.querySelector("symbol");
      expect(symbol?.querySelector("path")?.namespaceURI).toBe(SVG_NAMESPACE);
      expect(svg.querySelector("use")).toHaveAttribute(
        "href",
        `#${symbol?.id}`,
      );
    });

    it("gives each instance outside a provider its own symbol", () => {
      const first = renderIcon();
      const second = renderIcon();
      const firstId = first.querySelector("symbol")?.id;
      expect(firstId).toMatch(/-user$/);
      expect(second.querySelector("symbol")?.id).not.toBe(firstId);
    });

    it("passes the symbol id to the content", () => {
      const svg = renderIcon({ children: renderMasked });
      const id = svg.querySelector("symbol")?.id;
      expect(svg.querySelector("mask")).toHaveAttribute("id", `${id}-cutout`);
      expect(svg.querySelector("symbol > rect")).toHaveAttribute(
        "mask",
        `url(#${id}-cutout)`,
      );
    });
  });

  describe("accessibility", () => {
    it("renders decoratively by default", () => {
      const svg = renderIcon();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).not.toHaveAttribute("role");
      expect(svg).not.toHaveAttribute("aria-label");
    });

    it("exposes a named image when aria-label is provided", () => {
      renderIcon({ "aria-label": "User profile" });
      const svg = screen.getByRole("img", { name: "User profile" });
      expect(svg).not.toHaveAttribute("aria-hidden");
    });

    it("exposes a named image when aria-labelledby is provided", () => {
      const svg = renderIcon({ "aria-labelledby": "label-id" });
      expect(svg).toHaveAttribute("role", "img");
      expect(svg).not.toHaveAttribute("aria-hidden");
    });

    it("treats an empty aria-label as decorative", () => {
      const svg = renderIcon({ "aria-label": "" });
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).not.toHaveAttribute("role");
    });

    it("honours an explicit role", () => {
      renderIcon({ role: "presentation" });
      const svg = screen.getByRole("presentation");
      expect(svg).not.toHaveAttribute("aria-hidden");
    });
  });

  describe("styling", () => {
    it("applies the icon class and a consumer class", () => {
      const svg = renderIcon({ className: "test-class" });
      expect(svg).toHaveClass("ds", "icon", "test-class");
    });
  });
});

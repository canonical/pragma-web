import { describe, expect, it } from "vitest";
import badgeCss from "../../../react/ds-global/src/lib/component/Badge/styles.css?inline";
import tabsItemCss from "../../../react/ds-global/src/lib/component/Tabs/common/Item/styles.css?inline";
import tabsCss from "../../../react/ds-global/src/lib/component/Tabs/styles.css?inline";
import spacingRolesCss from "../../main/src/spacing-roles.css?raw";
import { computed, layersCss, render, tokensCss } from "./support/pages.js";

const badge = (id: string): string =>
  `<span class="ds badge" id="${id}">42</span>`;

const styles = [layersCss, tokensCss, badgeCss];
const legacyTokensCss = tokensCss.replaceAll(
  /^\s*--_typography-indicator-(?:font-size|line-height):.*;\r?$/gm,
  "",
);

const type = (doc: Document, id: string): number[] => {
  const style = computed(doc, id);
  return [
    Number.parseFloat(style.fontSize),
    Number.parseFloat(style.lineHeight),
  ];
};

const expectSameType = (actual: number[], expected: number[]): void => {
  for (const [index, value] of actual.entries())
    expect(value).toBeCloseTo(expected[index] ?? Number.NaN, 1);
};

describe("the private invariant-indicator type", () => {
  it("keeps one type in every density and responds to its private input", async () => {
    const doc = await render({
      root: "app",
      styles,
      body: [
        badge("default"),
        `<span class="dense">${badge("dense")}</span>`,
        `<span class="comfortable">${badge("comfortable")}</span>`,
      ].join(""),
    });
    const shipped = type(doc, "default");
    expectSameType(type(doc, "dense"), shipped);
    expectSameType(type(doc, "comfortable"), shipped);

    const root = doc.documentElement;
    root.style.setProperty("--_typography-indicator-font-size", "1rem");
    root.style.setProperty("--_typography-indicator-line-height", "1.25rem");
    const rem = Number.parseFloat(computed(doc, root).fontSize);
    for (const id of ["default", "dense", "comfortable"])
      expectSameType(type(doc, id), [rem, 1.25 * rem]);

    root.style.removeProperty("--_typography-indicator-font-size");
    root.style.removeProperty("--_typography-indicator-line-height");
    expectSameType(type(doc, "default"), shipped);
  });

  it("retains the shipped Badge type when the private provider is absent", async () => {
    const withProvider = await render({
      root: "",
      styles,
      body: badge("with-provider"),
    });
    const shipped = type(withProvider, "with-provider");
    const withoutProvider = await render({
      root: "",
      styles: [layersCss, legacyTokensCss, badgeCss],
      body: badge("without-provider"),
    });

    expect(legacyTokensCss).not.toContain("--_typography-indicator-");
    expectSameType(type(withoutProvider, "without-provider"), shipped);
  });

  it("declares the type in the token-only source and keeps the Badge outside density membership", () => {
    expect(spacingRolesCss).toMatch(/--_typography-indicator-font-size:/);
    expect(spacingRolesCss).toMatch(/--_typography-indicator-line-height:/);
    expect(badgeCss).not.toMatch(/data-ds-density|\.dense|\.comfortable/);
  });
});

describe("Tabs static indicator slot", () => {
  it("does not expose component-owned density support from an indicator tab", async () => {
    const doc = await render({
      root: "",
      styles: [layersCss, tokensCss, badgeCss, tabsCss, tabsItemCss],
      body: `<section class="app dense" dir="rtl">
  <nav class="ds tabs spacing-control-group">
    <ul class="tabs-list">
      <li class="ds tabs-item" data-active>
        <a
          class="ds tabs-link spacing-control-seat stroke-paint stroke-block-end"
          href="#machines"
          id="link"
          aria-current="page"
        ><span class="tabs-label">Machines</span> <span class="tabs-indicator">${badge("badge")}</span></a>
      </li>
    </ul>
  </nav>
</section>`,
    });
    const link = doc.getElementById("link");
    if (!link) throw new Error("missing Tabs Badge fixture node");

    expect(link).not.toHaveAttribute("data-ds-density-provider");
    expect(link).not.toHaveAttribute("data-ds-density-policy-version");
    expect(link.classList).not.toContain("tabs-static-chip-provider-v1");
    expect(
      computed(doc, link).getPropertyValue("--tabs-static-chip-inset").trim(),
    ).toBe("");
    expect(tabsItemCss).not.toContain("tabs-static-chip");
    expect(link.querySelector(".chip")).toBeNull();
  });
});

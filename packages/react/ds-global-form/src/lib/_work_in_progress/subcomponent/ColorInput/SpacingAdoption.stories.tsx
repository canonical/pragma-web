import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";
import { ColorInput } from "./ColorInput.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-mark": "11px",
  "--ds-spacing-item-block": "7px",
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-inset-surface-compact-block": "3px",
  "--ds-spacing-inset-surface-compact-inline": "5px",
  "--ds-spacing-field": "13px",
  "--ds-spacing-control-inset": "2px",
};

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("div");
  probe.style.cssText = `display:block;position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const box = (element: Element) => element.getBoundingClientRect();
const px = (value: string) => Number.parseFloat(value);

/** A control-seat metric, resolved with the tier's body metrics. */
const seatMetric = (host: Element, name: string): number => {
  const probe = document.createElement("div");
  probe.className = "ds spacing-control-seat-metrics";
  probe.style.cssText = `display:block;position:absolute;visibility:hidden;font-size:var(--ds-typography-body-font-size);line-height:var(--ds-typography-body-line-height);inline-size:var(${name})`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

/** The control seat's block padding, resolved with the tier's body metrics. */
const seat = (host: Element): number =>
  seatMetric(host, "--ds-control-padding-block");

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

const Picker = () => {
  const [value, setValue] = useState("#3b82f6");
  return <ColorInput value={value} onChange={setValue} />;
};

const assertTier = async (section: HTMLElement) => {
  const mark = resolve(section, "var(--ds-spacing-mark)");
  const itemBlock = resolve(section, "var(--ds-spacing-item-block)");
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const compactBlock = resolve(
    section,
    "var(--ds-spacing-inset-surface-compact-block)",
  );
  const compactInline = resolve(
    section,
    "var(--ds-spacing-inset-surface-compact-inline)",
  );

  const trigger = part(section, ".color-trigger");
  await expect(
    box(part(trigger, ".color-value")).left -
      box(part(trigger, ".color-preview")).right,
  ).toBeCloseTo(mark, 1);

  const popover = part(section, ".color-popover");
  await expect(popover.matches(":popover-open")).toBe(true);
  const style = getComputedStyle(popover);
  for (const side of ["paddingBlockStart", "paddingBlockEnd"] as const)
    await expect(Number.parseFloat(style[side])).toBeCloseTo(compactBlock, 1);
  for (const side of ["paddingInlineStart", "paddingInlineEnd"] as const)
    await expect(Number.parseFloat(style[side])).toBeCloseTo(compactInline, 1);

  const grid = part(popover, ".swatch-grid");
  const swatches = [...grid.querySelectorAll<HTMLElement>(".swatch")];
  const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
  await expect(swatches.length).toBeGreaterThan(columns);
  // The visible gaps between swatches are the item gaps, whatever sets the
  // popover's width.
  for (let index = 1; index < columns; index += 1)
    await expect(
      box(swatches[index]).left - box(swatches[index - 1]).right,
    ).toBeCloseTo(itemInline, 1);
  await expect(
    box(swatches[columns]).top - box(swatches[0]).bottom,
  ).toBeCloseTo(itemBlock, 1);

  // The popover attaches to its own trigger, and its sections meet.
  await expect(px(style.marginBlockStart)).toBe(0);
  await expect(box(popover).top - box(trigger).bottom).toBeCloseTo(0, 1);
  await expect(box(popover).left).toBeCloseTo(box(trigger).left, 1);
  const row = part(popover, ".hex-input-row");
  await expect(box(row).top - box(grid).bottom).toBeCloseTo(0, 1);
  // The divided hex row pads its own block edges with the compact inset.
  const rowStyle = getComputedStyle(row);
  await expect(px(rowStyle.paddingBlockStart)).toBeCloseTo(compactBlock, 1);
  await expect(px(rowStyle.paddingBlockEnd)).toBeCloseTo(compactBlock, 1);
  // The # is an affix that meets the hex input, and the hex input a seated
  // field with a paint frame that closes to the grid.
  const field = resolve(section, "var(--ds-spacing-field)");
  const prefixElement = part(row, ".hex-prefix");
  const hexElement = part(row, ".hex-input");
  const prefix = getComputedStyle(prefixElement);
  await expect(px(prefix.paddingInlineStart)).toBeCloseTo(field, 1);
  await expect(px(prefix.paddingInlineEnd)).toBeCloseTo(field, 1);
  await expect(box(hexElement).left - box(prefixElement).right).toBeCloseTo(
    0,
    1,
  );
  const hex = getComputedStyle(hexElement);
  const padding = seat(row);
  await expect(padding).toBeGreaterThan(0);
  await expect(px(hex.paddingInlineStart)).toBeCloseTo(field, 1);
  await expect(px(hex.paddingInlineEnd)).toBeCloseTo(field, 1);
  await expect(px(hex.paddingBlockStart)).toBeCloseTo(padding, 1);
  await expect(px(hex.paddingBlockEnd)).toBeCloseTo(padding, 1);
  await expect(px(hex.marginBlockEnd)).toBeCloseTo(
    seatMetric(row, "--ds-control-grid-compensation"),
    1,
  );
  for (const side of [
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
  ] as const)
    await expect(px(hex[side])).toBe(0);

  // In forced colours the shadows drop out: the resting frame is an outline
  // and the focused one a border image, and focus must change its colour.
  if (window.matchMedia("(forced-colors: active)").matches) {
    const frameColour = (style: CSSStyleDeclaration) =>
      style.borderImageSource !== "none"
        ? (style.borderImageSource.match(/rgba?\([^)]*\)/)?.[0] ?? "")
        : style.outlineStyle !== "none"
          ? style.outlineColor
          : "";
    const rest = frameColour(hex);
    await expect(rest).not.toBe("");
    hexElement.focus();
    try {
      await expect(hexElement.matches(":focus-visible")).toBe(true);
      const focus = frameColour(getComputedStyle(hexElement));
      await expect(focus).not.toBe("");
      await expect(focus).not.toBe(rest);
    } finally {
      hexElement.blur();
    }
  } else await expect(hex.boxShadow).toContain("inset");
};

const meta = {
  title: "_work_in_progress/subcomponent/ColorInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The colour preview is a mark beside the value. Each popover is a compact
 * surface attached to its own trigger, and its swatches are items of one unit
 * with visible item gaps between them. Its divided hex row meets the
 * swatches and pads its own block edges; the # is an affix that meets the hex
 * input, a seated field with a paint-only frame that closes to the grid. Each
 * check then repeats with distinct role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "1.5rem",
        padding: "1rem",
      }}
    >
      {tiers.map((tier) => (
        <section
          className={tier}
          data-color-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", inlineSize: "16rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <Picker />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-color-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) {
      part(section, ".color-trigger").click();
      await waitFor(() =>
        expect(part(section, ".color-popover").matches(":popover-open")).toBe(
          true,
        ),
      );
      await assertTier(section);
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
      try {
        await assertTier(section);
      } finally {
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
      }
    }
  },
};

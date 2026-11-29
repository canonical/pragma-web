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
  await expect(Number.parseFloat(getComputedStyle(grid).columnGap)).toBeCloseTo(
    itemInline,
    1,
  );
  const swatches = [...grid.querySelectorAll<HTMLElement>(".swatch")];
  const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
  await expect(swatches.length).toBeGreaterThan(columns);
  await expect(
    box(swatches[columns]).top - box(swatches[0]).bottom,
  ).toBeCloseTo(itemBlock, 1);
};

const meta = {
  title: "_work_in_progress/subcomponent/ColorInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The colour preview is a mark beside the value. The popover is a compact
 * surface, and its swatches are items of one unit. Each check then repeats
 * with distinct role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "20rem", padding: "1rem" }}>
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

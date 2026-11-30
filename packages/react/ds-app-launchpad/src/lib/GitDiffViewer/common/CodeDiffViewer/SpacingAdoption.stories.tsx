import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { diffExample } from "../../fixtures.js";
import { GitDiffViewer } from "../../index.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct type and inset values that no tier uses. */
const testType = {
  "--ds-typography-body-font-size": "15px",
  "--ds-typography-body-line-height": "28px",
  "--ds-spacing-control-inset": "3px",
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

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

const px = (value: string) => Number.parseFloat(value);

/**
 * The text seat's block-end margin: the applied inset plus the compensation
 * that closes the block on the baseline grid.
 */
const expectedEndMargin = (host: HTMLElement): number => {
  const grid = resolve(host, "var(--ds-spacing-baseline)");
  const nudge = resolve(host, "var(--ds-text-baseline-nudge)");
  const line = resolve(host, "var(--ds-typography-body-line-height)");
  const inset = Math.max(
    0,
    resolve(
      host,
      "var(--_text-seat-inset, var(--ds-spacing-control-inset, 0px))",
    ),
  );
  const precompensation = line + nudge;
  const compensation =
    Math.ceil((precompensation + nudge) / grid - 1e-3) * grid - precompensation;
  return inset + compensation;
};

const assertTier = async (section: HTMLElement) => {
  const size = resolve(section, "var(--ds-typography-body-font-size)");
  const line = resolve(section, "var(--ds-typography-body-line-height)");
  const table = part(section, ".diff-table");

  // Code is in the tier's root type: every code line is one body line.
  const code = [...table.querySelectorAll<HTMLElement>("td.diff-content pre")];
  await expect(code.length).toBeGreaterThan(2);
  for (const pre of code) {
    const style = getComputedStyle(pre);
    await expect(px(style.fontSize)).toBeCloseTo(size, 1);
    await expect(px(style.lineHeight)).toBeCloseTo(line, 1);
    await expect(pre.getBoundingClientRect().height).toBeCloseTo(line, 1);
  }

  // The diff is one block of root-size text on the text seat: its first line
  // starts at the control inset plus the nudge.
  const seat = document.createElement("div");
  seat.className = "ds spacing-control-seat-metrics";
  table.append(seat);
  const start = resolve(seat, "var(--ds-control-padding-block)");
  seat.remove();
  await expect(start).toBeGreaterThan(0);
  await expect(px(getComputedStyle(table).paddingBlockStart)).toBeCloseTo(
    start,
    1,
  );
  // The block end carries the seat's compensation, and the next sibling
  // starts after it.
  const end = expectedEndMargin(table);
  await expect(px(getComputedStyle(table).marginBlockEnd)).toBeCloseTo(end, 1);
  const probe = document.createElement("div");
  table.after(probe);
  await expect(probe.getBoundingClientRect().top).toBeCloseTo(
    table.getBoundingClientRect().bottom + end,
    1,
  );
  probe.remove();
  const first = part(table, "tr");
  await expect(
    first.getBoundingClientRect().top - table.getBoundingClientRect().top,
  ).toBeCloseTo(start, 1);
};

const meta = {
  title: "GitDiffViewer/CodeDiffViewer/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Diff code takes the tier's root type, one body line per code line, and
 * the diff block sits on the text seat. The check then repeats with a type
 * size, line height and control inset that no tier uses.
 */
export const TierType: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-code-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <GitDiffViewer diff={diffExample}>
            <GitDiffViewer.CodeDiffViewer />
          </GitDiffViewer>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-code-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testType))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testType))
          section.style.removeProperty(name);
    }
  },
};

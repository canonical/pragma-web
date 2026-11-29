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

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-control-inset": "3px",
  "--ds-spacing-inset-surface-compact-inline": "11px",
  "--ds-spacing-inset-surface-compact-block": "5px",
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

const assertTier = async (section: HTMLElement) => {
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const header = part(section, ".file-header");
  const collapse = part(header, ".collapse-button");
  const name = part(header, ".file-name");

  // Header contents are items of one row.
  await expect(
    Number.parseFloat(getComputedStyle(header).columnGap),
  ).toBeCloseTo(itemInline, 1);
  await expect(box(name).left - box(collapse).right).toBeCloseTo(itemInline, 1);

  // Both children of the right group are items of one row.
  const right = part(header, ".right-content");
  await expect(
    Number.parseFloat(getComputedStyle(right).columnGap),
  ).toBeCloseTo(itemInline, 1);
  const count = part(right, ".change-count");
  const extra = part(right, ".right-extra");
  await expect(box(extra).left - box(count).right).toBeCloseTo(itemInline, 1);

  // The collapse action is the icon-only square of the control seat.
  const seat = resolve(collapse, "var(--ds-control-padding-block)");
  await expect(seat).toBeGreaterThan(0);
  const style = getComputedStyle(collapse);
  await expect(Number.parseFloat(style.paddingBlockStart)).toBeCloseTo(seat, 1);
  await expect(Number.parseFloat(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
  const side =
    resolve(collapse, "var(--ds-typography-body-line-height)") + 2 * seat;
  await expect(box(collapse).width).toBeCloseTo(side, 1);
  await expect(box(collapse).height).toBeCloseTo(side, 1);

  // The bar is a compact surface, so it owns the compact insets.
  const inline = resolve(
    section,
    "var(--ds-spacing-inset-surface-compact-inline)",
  );
  const block = resolve(
    section,
    "var(--ds-spacing-inset-surface-compact-block)",
  );
  const bar = getComputedStyle(header);
  await expect(Number.parseFloat(bar.paddingInlineStart)).toBeCloseTo(
    inline,
    1,
  );
  await expect(Number.parseFloat(bar.paddingInlineEnd)).toBeCloseTo(inline, 1);
  await expect(Number.parseFloat(bar.paddingBlockStart)).toBeCloseTo(block, 1);
  await expect(Number.parseFloat(bar.paddingBlockEnd)).toBeCloseTo(block, 1);
};

const meta = {
  title: "GitDiffViewer/FileHeader/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Header contents sit one inline item gap apart, the collapse action is the
 * icon-only square of the control seat, and the bar owns the compact surface
 * insets. Each check then repeats with distinct role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-header-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <GitDiffViewer
            diff={diffExample}
            isCollapsed={false}
            onCollapseToggle={() => undefined}
          >
            <GitDiffViewer.FileHeader
              showChangeCount
              rightContent={<span className="right-extra">Extra</span>}
            />
          </GitDiffViewer>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-header-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};

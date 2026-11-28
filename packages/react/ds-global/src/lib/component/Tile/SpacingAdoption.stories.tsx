import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Icon } from "../Icon/index.js";
import Tile from "./Tile.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

/** The distance between each pair of consecutive header items. */
const itemGaps = (header: Element): number[] => {
  const items = Array.from(header.children).map((child) =>
    child.getBoundingClientRect(),
  );
  return items.slice(1).map((rect, index) => rect.left - items[index].right);
};

const meta = {
  title: "components/Tile/Spacing adoption",
  component: Tile,
} satisfies Meta<typeof Tile>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Header items are peers of one unit, so they are the item gap of the context
 * the tile renders in. `--tile-header-gap` overrides it.
 */
export const HeaderItemGap: Story = {
  tags: ["!autodocs"],
  args: { children: null },
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-header-gap-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <Tile>
            <Tile.Header>
              <Icon icon="edit" />
              <span>Tile header</span>
              <span>Draft</span>
            </Tile.Header>
            <Tile.Content>
              <p className="p">Tile content.</p>
            </Tile.Content>
          </Tile>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    for (const tier of tiers) {
      const section = canvasElement.querySelector<HTMLElement>(
        `[data-header-gap-tier="${tier}"]`,
      );
      const header = section?.querySelector<HTMLElement>(".tile-header");
      if (!section || !header) throw new Error(`Missing ${tier} tile header`);
      const item = resolve(section, "var(--ds-spacing-item-inline)");
      await expect(item).toBeGreaterThan(0);
      const gaps = itemGaps(header);
      await expect(gaps.length).toBe(2);
      for (const gap of gaps) await expect(gap).toBeCloseTo(item, 1);
      // The stock inline item gap equals the former 8px default, so a distinct
      // role value proves the header follows the role.
      section.style.setProperty("--ds-spacing-item-inline", "13px");
      for (const gap of itemGaps(header)) await expect(gap).toBeCloseTo(13, 1);
      section.style.removeProperty("--ds-spacing-item-inline");
      header.style.setProperty("--tile-header-gap", "3px");
      for (const gap of itemGaps(header)) await expect(gap).toBeCloseTo(3, 1);
      header.style.removeProperty("--tile-header-gap");
    }
  },
};

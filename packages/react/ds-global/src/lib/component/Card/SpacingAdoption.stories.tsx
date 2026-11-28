import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import Card from "./Card.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};
const tags = ["LTS", "Desktop", "Server", "Cloud", "IoT"];

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

/** The distance between each pair of consecutive wrapped rows. */
const rowGaps = (footer: Element): number[] => {
  const rows = new Map<number, { top: number; bottom: number }>();
  for (const child of Array.from(footer.children)) {
    const rect = child.getBoundingClientRect();
    const key = Math.round(rect.top);
    const row = rows.get(key);
    rows.set(key, {
      top: rect.top,
      bottom: Math.max(row?.bottom ?? rect.bottom, rect.bottom),
    });
  }
  const ordered = [...rows.values()].sort((a, b) => a.top - b.top);
  return ordered.slice(1).map((row, index) => row.top - ordered[index].bottom);
};

const meta = {
  title: "components/Card/Spacing adoption",
  component: Card,
  parameters: { grid: false },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Wrapped footer rows are items of one unit, so they are the item gap of the
 * context the card renders in. `--card-footer-gap` overrides it.
 */
export const FooterItemGap: Story = {
  tags: ["!autodocs"],
  args: { children: null },
  render: () => (
    <main style={{ display: "flex", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-footer-gap-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "12rem",
              gridTemplateRows: "repeat(4, auto)",
            }}
          >
            <Card>
              <Card.Content>
                <p className="p">Wrapped footer</p>
              </Card.Content>
              <Card.Footer>
                {tags.map((tag) => (
                  <span
                    key={tag}
                    style={{ inlineSize: "4.5rem", whiteSpace: "nowrap" }}
                  >
                    {tag}
                  </span>
                ))}
              </Card.Footer>
            </Card>
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    for (const tier of tiers) {
      const section = canvasElement.querySelector(
        `[data-footer-gap-tier="${tier}"]`,
      );
      const footer = section?.querySelector<HTMLElement>(".card-footer");
      if (!section || !footer) throw new Error(`Missing ${tier} card footer`);
      const item = resolve(section, "var(--ds-spacing-item-block)");
      await expect(item).toBeGreaterThan(0);
      const gaps = rowGaps(footer);
      await expect(gaps.length).toBeGreaterThan(0);
      for (const gap of gaps) await expect(gap).toBeCloseTo(item, 1);
      footer.style.setProperty("--card-footer-gap", "3px");
      for (const gap of rowGaps(footer)) await expect(gap).toBeCloseTo(3, 1);
      footer.style.removeProperty("--card-footer-gap");
    }
  },
};

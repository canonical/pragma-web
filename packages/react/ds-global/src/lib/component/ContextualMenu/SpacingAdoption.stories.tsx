import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { expect } from "storybook/test";
import { Icon } from "../Icon/index.js";
import { ContextualMenuItem } from "./index.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

const item = {
  key: "mark-gap",
  label: "Open details",
  icon: <Icon icon="edit" />,
  items: [{ key: "mark-gap-child", label: "Child" }],
} as React.ComponentProps<typeof ContextualMenuItem>["item"];

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const meta = {
  title: "components/ContextualMenu/Spacing adoption",
  component: ContextualMenuItem,
} satisfies Meta<typeof ContextualMenuItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The icon-to-label and label-to-caret gaps of a menu item are the mark gap
 * of the context it renders in. `--contextual-menu-item-gap` overrides it.
 */
export const MarkGap: Story = {
  tags: ["!autodocs"],
  args: { item, itemProps: { role: "menuitem" }, onSelect: () => undefined },
  render: (args) => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-mark-gap-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <div
            className="ds contextual-menu__surface"
            role="menu"
            aria-label={`${tierLabels[tier]} menu`}
            style={{ inlineSize: "16rem" }}
          >
            <ContextualMenuItem {...args} />
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    for (const tier of tiers) {
      const section = canvasElement.querySelector(
        `[data-mark-gap-tier="${tier}"]`,
      );
      const row = section?.querySelector<HTMLElement>(".contextual-menu-item");
      const icon = row?.querySelector(":scope > .icon");
      const label = row?.querySelector(":scope > .label");
      const caret = row?.querySelector(":scope > .caret");
      if (!section || !row || !icon || !label || !caret)
        throw new Error(`Missing ${tier} menu item anatomy`);
      const gaps = () => [
        label.getBoundingClientRect().left - icon.getBoundingClientRect().right,
        caret.getBoundingClientRect().left -
          label.getBoundingClientRect().right,
      ];
      const mark = resolve(section, "var(--ds-spacing-mark)");
      await expect(mark).toBeGreaterThan(0);
      for (const gap of gaps()) await expect(gap).toBeCloseTo(mark, 1);
      row.style.setProperty("--contextual-menu-item-gap", "3px");
      for (const gap of gaps()) await expect(gap).toBeCloseTo(3, 1);
      row.style.removeProperty("--contextual-menu-item-gap");
    }
  },
};

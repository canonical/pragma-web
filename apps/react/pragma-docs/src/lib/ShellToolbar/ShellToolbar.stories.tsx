import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import ShellToolbar from "./ShellToolbar.js";

const meta: Meta<typeof ShellToolbar> = {
  title: "Shell/ShellToolbar",
  component: ShellToolbar,
  tags: ["autodocs"],
  args: {
    baseline: false,
    tier: "site",
    onBaselineChange: fn(),
    onTierChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ShellToolbar>;

/** The frame's first render: no grid, the Sites context. */
export const Default: Story = {};

/** A page that declares variants adds the Version select. */
export const WithVersion: Story = {
  args: {
    variants: [
      { id: "flat-chips", label: "Flat · chips", search: {} },
      { id: "cards-tabs", label: "Cards · tabs", search: {} },
    ],
    variant: "flat-chips",
    onVariantChange: fn(),
  },
};

/** The baseline grid on, in the Sites context. */
export const SitesWithBaseline: Story = {
  args: { baseline: true, tier: "site" },
};

/** Previewing the Documentation context. */
export const Documentation: Story = {
  args: { tier: "docs" },
};

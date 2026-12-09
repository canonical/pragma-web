import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import ShellToolbar from "./ShellToolbar.js";

const meta: Meta<typeof ShellToolbar> = {
  title: "Shell/ShellToolbar",
  component: ShellToolbar,
  tags: ["autodocs"],
  args: {
    baseline: false,
    tier: "docs",
    onBaselineChange: fn(),
    onTierChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ShellToolbar>;

/** The frame's first render: no grid, the Documentation context. */
export const Default: Story = {};

/** The baseline grid on, in the Sites context. */
export const SitesWithBaseline: Story = {
  args: { baseline: true, tier: "site" },
};

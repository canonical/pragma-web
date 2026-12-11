import { MODIFIER_FAMILIES } from "@canonical/ds-types";
import type { Meta, StoryObj } from "@storybook/react-vite";
import Component from "./Badge.js";

const meta = {
  title: "_work_in_progress/component/Badge",
  component: Component,
  argTypes: {
    value: { control: { type: "number" } },
    severity: {
      options: [undefined, ...MODIFIER_FAMILIES.severity],
      control: { type: "radio" },
    },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    value: 1500,
  },
};

/**
 * Severity modifiers reflect a condition: information, warning, error.
 */
export const Severity: Story = {
  render: (args) => (
    <div
      style={{ display: "inline-flex", gap: "var(--spacing-horizontal-small)" }}
    >
      <Component {...args} />
      {MODIFIER_FAMILIES.severity.map((value) => (
        <Component key={value} {...args} severity={value} />
      ))}
    </div>
  ),
  args: { value: 42 },
};

import { MODIFIER_FAMILIES } from "@canonical/ds-types";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { fn } from "storybook/test";
import Component from "./Chip.js";

const meta = {
  title: "_work_in_progress/component/Chip",
  component: Component,
  argTypes: {
    severity: {
      options: [undefined, ...MODIFIER_FAMILIES.severity],
      control: { type: "radio" },
    },
    release: {
      options: [undefined, ...MODIFIER_FAMILIES.release],
      control: { type: "radio" },
    },
  },
} satisfies Meta<typeof Component>;

const chipGroupStyle = {
  display: "flex",
  flexWrap: "wrap",
  rowGap: "var(--ds-spacing-item-block)",
  columnGap: "var(--ds-spacing-item-inline)",
} satisfies CSSProperties;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    value: "24.04",
  },
};

/**
 * Severity modifiers reflect status of the chip's subject.
 */
export const Severity: Story = {
  render: (args) => (
    <div style={chipGroupStyle}>
      <Component lead="LTS" value="20.04" {...args} />
      {MODIFIER_FAMILIES.severity.map((value) => (
        <Component key={value} {...args} value={value} severity={value} />
      ))}
    </div>
  ),
  args: { value: "Not rendered" },
};

/**
 * Release modifiers indicate the maturity stage.
 */
export const Release: Story = {
  render: (args) => (
    <div style={chipGroupStyle}>
      {MODIFIER_FAMILIES.release.map((value) => (
        <Component key={value} {...args} value={value} release={value} />
      ))}
    </div>
  ),
  args: { value: "Not rendered" },
};

export const Clickable: Story = {
  args: {
    onClick: fn(),
    value: "Download",
  },
};

export const Dismissible: Story = {
  args: {
    onDismiss: fn(),
    value: "Dismiss",
  },
};

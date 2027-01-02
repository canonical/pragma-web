import { ICON_NAMES } from "@canonical/ds-assets";
import { MODIFIER_FAMILIES } from "@canonical/ds-types";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../Badge/index.js";
import Component from "./Tag.js";

const meta = {
  title: "components/Tag",
  component: Component,
  args: {
    value: "Ubuntu",
  },
  argTypes: {
    severity: {
      options: [undefined, ...MODIFIER_FAMILIES.severity],
      control: { type: "radio" },
    },
    release: {
      options: [undefined, ...MODIFIER_FAMILIES.release],
      control: { type: "radio" },
    },
    icon: {
      options: [undefined, ...ICON_NAMES],
      control: { type: "select" },
    },
    badge: { control: false },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A tag shows read-only metadata. It takes no action and no focus; use a
 * `Chip` when the user can activate or dismiss the item.
 */
export const Default: Story = {};

/**
 * A lead names the attribute the value belongs to.
 */
export const WithLead: Story = {
  args: { lead: "Status", value: "Active" },
};

/**
 * A leading icon from the design-system icon set.
 */
export const WithIcon: Story = {
  args: { icon: "archive", value: "Archived" },
};

/**
 * A badge follows the value, for example to show a count.
 */
export const WithBadge: Story = {
  args: { lead: "Projects", value: "Active", badge: <Badge value={3} /> },
};

/**
 * Severity modifiers reflect a condition of the tag's subject. The first tag
 * is the neutral default, with no modifier.
 */
export const Severity: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--dimension-050)" }}>
      <Component {...args} lead="Status" value="neutral" />
      {MODIFIER_FAMILIES.severity.map((severity) => (
        <Component
          {...args}
          key={severity}
          lead="Status"
          value={severity}
          severity={severity}
        />
      ))}
    </div>
  ),
};

/**
 * Release modifiers indicate the maturity stage of the tag's subject.
 */
export const Release: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--dimension-050)" }}>
      {MODIFIER_FAMILIES.release.map((release) => (
        <Component
          {...args}
          key={release}
          lead="Stage"
          value={release}
          release={release}
        />
      ))}
    </div>
  ),
};

/**
 * When its container is too narrow, the value is truncated. The full text stays
 * available as a native tooltip. Avoid truncation where possible.
 */
export const Truncated: Story = {
  args: {
    lead: "Description",
    value: "A very long value that does not fit in its container",
  },
  render: (args) => (
    <div style={{ inlineSize: "14rem" }}>
      <Component {...args} />
    </div>
  ),
};

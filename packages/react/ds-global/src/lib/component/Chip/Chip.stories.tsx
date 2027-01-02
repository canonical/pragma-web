import { ICON_NAMES } from "@canonical/ds-assets";
import { MODIFIER_FAMILIES } from "@canonical/ds-types";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Badge } from "../Badge/index.js";
import Component from "./Chip.js";
import type { ChipProps } from "./types.js";

/**
 * The props both kinds of chip share, picked from the story args. Spreading
 * the union-typed args directly fails type-checking.
 */
const pickSharedArgs = ({
  value,
  lead,
  icon,
  badge,
  severity,
  release,
}: Pick<
  ChipProps,
  "value" | "lead" | "icon" | "badge" | "severity" | "release"
>) => ({
  value,
  lead,
  icon,
  badge,
  severity,
  release,
});

const meta = {
  title: "components/Chip",
  component: Component,
  args: {
    value: "Ubuntu",
    onClick: fn(),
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
    disabled: { control: { type: "boolean" } },
    badge: { control: false },
    onClick: { control: false },
    onDismiss: {
      control: false,
      description:
        "Called when the dismiss button is clicked. Makes the chip dismissible; cannot be combined with `onClick`.",
    },
    dismissProps: {
      control: false,
      description:
        'Props forwarded to the dismiss button, for example `{ disabled: true }` or a custom `aria-label`. By default the button is named after the chip\'s text: "Dismiss Owner: Bob".',
    },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * **Action chip.** `onClick` is the chip's one action: the whole chip is a
 * `<button>` that takes focus, and activating it runs the action, such as
 * applying a filter. A chip has exactly one action — either `onClick` or
 * `onDismiss`. Both, or neither, is a type error; read-only metadata belongs
 * on a `Tag`.
 */
export const Default: Story = {};

/**
 * **A chip has exactly one action — either/or.** Left: `onClick` makes the
 * chip itself the action. Right: `onDismiss` makes only the chip's dismiss
 * control the action. Passing both, or neither, is a type error.
 */
export const ActionOrDismiss: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--dimension-100)" }}>
      <Component
        {...pickSharedArgs(args)}
        lead="Owner"
        value="Bob"
        onClick={args.onClick ?? fn()}
      />
      <Component
        {...pickSharedArgs(args)}
        lead="Owner"
        value="Bob"
        onDismiss={fn()}
      />
    </div>
  ),
};

/**
 * **Dismissible chip.** `onDismiss` is the chip's one action: the chip itself
 * is a `<span>`, and only its dismiss control takes focus, for example to
 * remove an applied filter. Native props for the control go through
 * `dismissProps`.
 */
export const Dismissible: Story = {
  parameters: {
    controls: { exclude: ["onClick", "disabled", "lead", "value"] },
  },
  render: (args) => (
    <Component
      {...pickSharedArgs(args)}
      lead="Owner"
      value="Bob"
      onDismiss={fn()}
    />
  ),
};

/**
 * A lead names the attribute the value belongs to.
 */
export const WithLead: Story = {
  args: { lead: "Category" },
};

/**
 * A leading icon from the design-system icon set.
 */
export const WithIcon: Story = {
  args: { icon: "archive", value: "Archive" },
};

/**
 * A badge follows the value, for example to show a count.
 */
export const WithBadge: Story = {
  args: { lead: "Projects", badge: <Badge value={3} /> },
};

/**
 * Severity modifiers reflect a condition of the chip's subject. The first
 * row shows the action chips at full strength; the second row shows the same
 * chips **disabled**, each severity in its disabled tint.
 */
export const Severity: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--dimension-100)",
      }}
    >
      <div style={{ display: "flex", gap: "var(--dimension-050)" }}>
        <Component
          {...pickSharedArgs(args)}
          lead="Status"
          value="neutral"
          onClick={args.onClick ?? fn()}
        />
        {MODIFIER_FAMILIES.severity.map((severity) => (
          <Component
            {...pickSharedArgs(args)}
            key={severity}
            lead="Status"
            value={severity}
            severity={severity}
            onClick={args.onClick ?? fn()}
          />
        ))}
      </div>
      <div style={{ display: "flex", gap: "var(--dimension-050)" }}>
        <Component
          {...pickSharedArgs(args)}
          disabled
          lead="Status"
          value="neutral"
          onClick={args.onClick ?? fn()}
        />
        {MODIFIER_FAMILIES.severity.map((severity) => (
          <Component
            {...pickSharedArgs(args)}
            key={severity}
            disabled
            lead="Status"
            value={severity}
            severity={severity}
            onClick={args.onClick ?? fn()}
          />
        ))}
      </div>
    </div>
  ),
};

/**
 * Release modifiers indicate the maturity stage of the chip's subject. The
 * first row shows the action chips at full strength; the second row shows the
 * same chips **disabled**.
 */
export const Release: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--dimension-100)",
      }}
    >
      <div style={{ display: "flex", gap: "var(--dimension-050)" }}>
        {MODIFIER_FAMILIES.release.map((release) => (
          <Component
            {...pickSharedArgs(args)}
            key={release}
            lead="Stage"
            value={release}
            release={release}
            onClick={args.onClick ?? fn()}
          />
        ))}
      </div>
      <div style={{ display: "flex", gap: "var(--dimension-050)" }}>
        {MODIFIER_FAMILIES.release.map((release) => (
          <Component
            {...pickSharedArgs(args)}
            key={release}
            disabled
            lead="Stage"
            value={release}
            release={release}
            onClick={args.onClick ?? fn()}
          />
        ))}
      </div>
    </div>
  ),
};

/**
 * A disabled action chip cannot be activated.
 */
export const Disabled: Story = {
  args: { lead: "Category", disabled: true },
  argTypes: { disabled: { control: false } },
};

/**
 * Disabling the dismiss control disables the whole chip, for example while the
 * removal is saving.
 */
export const DismissibleDisabled: Story = {
  parameters: {
    controls: { exclude: ["onClick", "disabled", "lead", "value"] },
  },
  render: (args) => (
    <Component
      {...pickSharedArgs(args)}
      lead="Owner"
      value="Bob"
      onDismiss={fn()}
      dismissProps={{ disabled: true }}
    />
  ),
};

/**
 * **Customizing the dismiss control.** `dismissProps` forwards native button
 * props to the control. Left: a custom `aria-label` gives the ✕ an accessible
 * name of its own, for when the chip's text is not context enough. Right: any
 * other native prop works the same way, here a `title` tooltip. The control's
 * default name is derived from the chip's own `lead: value` text.
 */
export const DismissProps: Story = {
  parameters: {
    controls: { exclude: ["onClick", "disabled", "lead", "value"] },
  },
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--dimension-100)" }}>
      <Component
        {...pickSharedArgs(args)}
        lead="Owner"
        value="Bob"
        onDismiss={fn()}
        dismissProps={{ "aria-label": "Remove the Owner filter" }}
      />
      <Component
        {...pickSharedArgs(args)}
        lead="Stage"
        value="Beta"
        onDismiss={fn()}
        dismissProps={{ title: "Remove this filter" }}
      />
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
      <Component
        {...pickSharedArgs(args)}
        // `disabled` exists only on the action chip's side of the props union.
        disabled={"disabled" in args ? args.disabled : undefined}
        onClick={args.onClick ?? fn()}
      />
    </div>
  ),
};

import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { withSideNavShell } from "../../../../../../../storybook/navigation/story-utils.js";
import Button from "./Button.js";

const meta: Meta<typeof Button> = {
  title: "Components/SideNavigation/Item/Button",
  component: Button,
  parameters: { layout: "fullscreen" },
  decorators: [
    withSideNavShell,
    (Story) => (
      <ul className="list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
        <Story />
      </ul>
    ),
  ],
  args: { onClick: fn() },
};

export default meta;
type Story = StoryObj<typeof Button>;

/** An action row — e.g. "Log out". */
export const Default: Story = {
  args: {
    children: "Log out",
    icon: "log-out",
  },
};

/** A disabled action row. */
export const Disabled: Story = {
  args: {
    ...Default.args,
    disabled: true,
  },
};

/** An action row with a trailing badge. */
export const WithSlot: Story = {
  args: {
    children: "Notifications",
    icon: "notifications",
    slot: <span>3</span>,
  },
};

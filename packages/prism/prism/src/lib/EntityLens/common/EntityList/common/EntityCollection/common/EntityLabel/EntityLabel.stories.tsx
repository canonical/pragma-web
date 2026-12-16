import type { Meta, StoryObj } from "@storybook/react-vite";
import { LensSite } from "../../../../../../../../testing/lensSite.js";
import Component from "./EntityLabel.js";

const meta = {
  title: "Lenses/EntityLens/EntityList/EntityLabel",
  component: Component,
  render: () => (
    <div className="grid intrinsic">
      <LensSite url="/components" />
    </div>
  ),
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Each thing's name in the table, as a chip linked to its page. */
export const Default: Story = {};

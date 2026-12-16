import type { Meta, StoryObj } from "@storybook/react-vite";
import { LensSite } from "../../../../../../testing/lensSite.js";
import Component from "./EntityCollection.js";

const meta = {
  title: "Lenses/EntityLens/EntityList/EntityCollection",
  component: Component,
  render: () => (
    <div className="grid intrinsic">
      <LensSite url="/components" />
    </div>
  ),
  args: { label: "Components", rows: [] },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A page of things as a table, switched to cards with the layout buttons. */
export const Default: Story = {};

import type { Meta, StoryObj } from "@storybook/react-vite";
import { LensSite } from "../../../../testing/lensSite.js";
import Component from "./EntityItem.js";

const noteA = encodeURIComponent("https://example.com/a");

const meta = {
  title: "Lenses/EntityLens/EntityItem",
  component: Component,
  render: (_args, { parameters }) => (
    <div className="grid intrinsic">
      <LensSite url={parameters.url as string} />
    </div>
  ),
  args: { name: "notes", views: [], children: null },
  parameters: { url: `/notes/${noteA}` },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A thing with several views, on its first. */
export const SeveralViews: Story = {};

/** A thing with one view: no list of views. */
export const OneView: Story = {
  parameters: {
    url: `/components/${encodeURIComponent("https://ds.canonical.com/Button")}`,
  },
};

/** An address the graph does not have. */
export const Missing: Story = {
  parameters: {
    url: `/notes/${encodeURIComponent("https://example.com/none")}`,
  },
};

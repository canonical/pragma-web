import type { Meta, StoryObj } from "@storybook/react-vite";
import { LensSite } from "../../../../testing/lensSite.js";
import Component from "./EntitySections.js";

const meta = {
  title: "Lenses/EntityLens/EntitySections",
  component: Component,
  render: () => (
    <div className="grid intrinsic">
      <LensSite
        url={`/notes/${encodeURIComponent("https://example.com/a")}/parts`}
      />
    </div>
  ),
  args: { uri: "https://example.com/a", sections: [] },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A view in sections: a summary and the thing's facts. */
export const Default: Story = {};

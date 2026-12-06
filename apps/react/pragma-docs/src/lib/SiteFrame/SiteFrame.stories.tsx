import type { Meta, StoryObj } from "@storybook/react-vite";
import { withRouter } from "../../../.storybook/decorators/index.js";
import { storyRoutes } from "../SiteNavigation/storyRoutes.js";
import SiteFrame from "./SiteFrame.js";

const meta: Meta<typeof SiteFrame> = {
  title: "SiteFrame/SiteFrame",
  component: SiteFrame,
  tags: ["autodocs"],
  decorators: [withRouter({ routes: storyRoutes })],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof SiteFrame>;

/** The whole frame: the navigation column, the mode strip and the page. */
export const Frame: Story = {
  args: {
    children: (
      <section>
        <h1>The page</h1>
        <p>Everything around this section stays mounted between pages.</p>
      </section>
    ),
  },
};

/** The underground surface a graph well sinks into. */
export const UndergroundWell: Story = {
  args: {
    children: (
      <section>
        <h1>Underground</h1>
        <div
          className="underground"
          style={{ blockSize: "16rem", display: "grid", placeItems: "center" }}
        >
          <p>A graph well sinks here.</p>
        </div>
      </section>
    ),
  },
};

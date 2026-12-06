import type { Meta, StoryObj } from "@storybook/react-vite";
import { GraphSite } from "../../../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../../../testing/lensSite.js";
import articleView from "../../../../articleView.js";
import factsView from "../../../../factsView.js";
import Component from "./EntityViewsNav.js";

const meta = {
  title: "Lenses/EntityLens/EntityItem/EntityViewsNav",
  component: Component,
  decorators: [
    (Story) => (
      <GraphSite routes={lensRoutes} url="/notes">
        <Story />
      </GraphSite>
    ),
  ],
  args: {
    name: "notes",
    uri: "https://example.com/a",
    current: "notes:facts",
    views: [
      ["facts", factsView],
      ["article", articleView],
    ],
  },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The views of a thing, the first on show. */
export const Default: Story = {};

/** The second view on show. */
export const SecondOnShow: Story = { args: { current: "notes:article" } };

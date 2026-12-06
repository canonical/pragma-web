import type { Meta, StoryObj } from "@storybook/react-vite";
import { GraphSite } from "../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../testing/lensSite.js";
import Component from "./EntityArticle.js";

const meta = {
  title: "Lenses/EntityLens/EntityArticle",
  component: Component,
  decorators: [
    (Story) => (
      <GraphSite routes={lensRoutes} url="/components">
        <Story />
      </GraphSite>
    ),
  ],
  args: { uri: "https://ds.canonical.com/Link" },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A thing's definition, which says more than its description. */
export const Default: Story = {};

/** A thing whose definition only repeats its description. */
export const NothingMore: Story = {
  args: { uri: "https://ds.canonical.com/Button" },
};

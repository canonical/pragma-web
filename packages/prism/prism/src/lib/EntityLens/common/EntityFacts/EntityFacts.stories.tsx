import type { Meta, StoryObj } from "@storybook/react-vite";
import { GraphSite } from "../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../testing/lensSite.js";
import Component from "./EntityFacts.js";

const meta = {
  title: "Lenses/EntityLens/EntityFacts",
  component: Component,
  decorators: [
    (Story) => (
      <GraphSite routes={lensRoutes} url="/components">
        <Story />
      </GraphSite>
    ),
  ],
  args: { uri: "https://ds.canonical.com/Button" },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A thing's facts by name. */
export const Default: Story = {};

/** A thing with no facts. */
export const NoFacts: Story = { args: { uri: "https://example.com/bare" } };

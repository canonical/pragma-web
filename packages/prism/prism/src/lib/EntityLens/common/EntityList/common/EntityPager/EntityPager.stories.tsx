import type { Meta, StoryObj } from "@storybook/react-vite";
import { GraphSite } from "../../../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../../../testing/lensSite.js";
import Component from "./EntityPager.js";

const meta = {
  title: "Lenses/EntityLens/EntityList/EntityPager",
  component: Component,
  decorators: [
    (Story) => (
      <GraphSite routes={lensRoutes} url="/notes">
        <Story />
      </GraphSite>
    ),
  ],
  args: { name: "notes", label: "Notes", previous: "101", next: "200" },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A page between two others. */
export const Between: Story = {};

/** The first page: only a link forward. */
export const First: Story = { args: { previous: null } };

/** The last page: only a link back. */
export const Last: Story = { args: { next: null } };

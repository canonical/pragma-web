import type { Meta, StoryObj } from "@storybook/react-vite";
import { withRouter } from "../../../.storybook/decorators/index.js";
import SiteNavigation from "./SiteNavigation.js";
import { storyRoutes } from "./storyRoutes.js";

const meta: Meta<typeof SiteNavigation> = {
  title: "SiteNavigation/SiteNavigation",
  component: SiteNavigation,
  tags: ["autodocs"],
  decorators: [withRouter({ routes: storyRoutes })],
};

export default meta;
type Story = StoryObj<typeof SiteNavigation>;

/** The column: brand, search, the lenses with their shortcuts, utilities. */
export const Default: Story = {};

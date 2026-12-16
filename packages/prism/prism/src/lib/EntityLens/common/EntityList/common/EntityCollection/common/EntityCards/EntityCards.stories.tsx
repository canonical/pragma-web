import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { LensSite } from "../../../../../../../../testing/lensSite.js";
import Component from "./EntityCards.js";

const meta = {
  title: "Lenses/EntityLens/EntityList/EntityCards",
  component: Component,
  render: () => (
    <div className="grid intrinsic">
      <LensSite url="/components" />
    </div>
  ),
  args: { label: "Components" },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The page's things as cards, once the reader chooses them. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole("button", { name: "Cards" }));
    await expect(
      canvas.getByRole("list", { name: "Components" }),
    ).toBeInTheDocument();
  },
};

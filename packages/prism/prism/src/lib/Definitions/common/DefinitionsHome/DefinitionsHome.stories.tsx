import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import Component from "./DefinitionsHome.js";

const meta = {
  title: "Lenses/Definitions/DefinitionsHome",
  component: Component,
  args: { name: "definitions", label: "Definitions" },
  decorators: [
    (Story) => (
      <DefinitionsSite>
        <Story />
      </DefinitionsSite>
    ),
  ],
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The lens's list page, beside the tree. */
export const Default: Story = {};

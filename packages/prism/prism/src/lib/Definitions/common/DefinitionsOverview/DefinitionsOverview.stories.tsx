import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import Component from "./DefinitionsOverview.js";

const meta = {
  title: "Lenses/Definitions/DefinitionsOverview",
  component: Component,
  args: { name: "definitions", label: "Definitions" },
  decorators: [
    (Story) => (
      <DefinitionsSite url="/definitions/overview">
        <div className="grid intrinsic">
          <Story />
        </div>
      </DefinitionsSite>
    ),
  ],
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every class of the test graph on one canvas, drawn once scripts run. */
export const Default: Story = {};

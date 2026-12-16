import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import Component from "./DefinitionsFrame.js";

const meta = {
  title: "Lenses/Definitions/DefinitionsFrame",
  component: Component,
  args: {
    name: "definitions",
    children: <p>The page of the term on show.</p>,
  },
  decorators: [
    (Story) => (
      <DefinitionsSite url="/definitions/ds:Component">
        <div className="grid intrinsic">
          <Story />
        </div>
      </DefinitionsSite>
    ),
  ],
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The tree of terms beside a term's page, the term on show marked. */
export const Default: Story = {};

import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import Component from "./TermLink.js";

const meta = {
  title: "Lenses/Definitions/TermLink",
  component: Component,
  args: { name: "definitions", term: "ds:Tier", children: "Tier" },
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

/** A link to a term's page. */
export const Default: Story = {};

/** The term on show, marked as the current page. */
export const Current: Story = { args: { current: true } };

import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import Component from "./TermPage.js";

const meta = {
  title: "Lenses/Definitions/TermPage",
  component: Component,
  args: { name: "definitions", term: "ds:Component" },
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

/** A class: its inspector and its neighbourhood. */
export const Class: Story = {};

/** A property: its inspector. */
export const Property: Story = {
  args: { term: "https://ds.canonical.com/tier" },
};

/** A term the graph does not have. */
export const Unknown: Story = { args: { term: "ds:Nothing" } };

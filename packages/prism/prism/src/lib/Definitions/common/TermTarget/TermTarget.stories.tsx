import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import Component from "./TermTarget.js";

const meta = {
  title: "Lenses/Definitions/TermTarget",
  component: Component,
  args: {
    name: "definitions",
    uri: "https://ds.canonical.com/Tier",
    termKeys: new Map([["https://ds.canonical.com/Tier", "ds:Tier"]]),
  },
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

/** A class the graph has loaded, linked to its page. */
export const Class: Story = {};

/** Anything else, such as a datatype, by its IRI. */
export const Datatype: Story = {
  args: { uri: "http://www.w3.org/2001/XMLSchema#string" },
};

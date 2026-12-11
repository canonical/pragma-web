import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../../../testing/definitionsSite.js";
import { Answer } from "../../../../../Answer/index.js";
import {
  type PrismDefinitionsQuery,
  prismDefinitionsQuery,
} from "../../../../../graphql/index.js";
import Component from "./OverviewCanvas.js";

const meta = {
  title: "Lenses/Definitions/DefinitionsOverview/OverviewCanvas",
  component: Component,
} satisfies Meta;

export default meta;

// Drawn from the answer the story fetches, so it takes no args.
type Story = StoryObj;

/** Every class of the test graph, each joined to its superclass. */
export const Default: Story = {
  render: () => (
    <DefinitionsSite url="/definitions/overview">
      <div style={{ blockSize: "32rem" }}>
        <Answer<PrismDefinitionsQuery>
          query={prismDefinitionsQuery}
          variables={{}}
        >
          {({ ontologies }) => (
            <Component name="definitions" ontologies={ontologies} />
          )}
        </Answer>
      </div>
    </DefinitionsSite>
  ),
};

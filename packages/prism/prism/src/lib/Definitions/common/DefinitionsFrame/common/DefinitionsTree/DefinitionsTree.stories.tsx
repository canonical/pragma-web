import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../../../testing/definitionsSite.js";
import { Answer } from "../../../../../Answer/index.js";
import {
  type PrismDefinitionsQuery,
  prismDefinitionsQuery,
} from "../../../../../graphql/index.js";
import Component from "./DefinitionsTree.js";

const meta = {
  title: "Lenses/Definitions/DefinitionsFrame/DefinitionsTree",
  component: Component,
} satisfies Meta;

export default meta;

// Drawn from the answer the story fetches, so it takes no args.
type Story = StoryObj;

/** Every ontology of the test graph, its classes by superclass. */
export const Default: Story = {
  render: () => (
    <DefinitionsSite>
      <Answer<PrismDefinitionsQuery>
        query={prismDefinitionsQuery}
        variables={{}}
      >
        {({ ontologies }) => (
          <Component
            name="definitions"
            ontologies={ontologies}
            term="ds:Tier"
          />
        )}
      </Answer>
    </DefinitionsSite>
  ),
};

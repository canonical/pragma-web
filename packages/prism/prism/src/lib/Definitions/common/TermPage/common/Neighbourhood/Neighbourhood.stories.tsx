import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefinitionsSite } from "../../../../../../testing/definitionsSite.js";
import { Answer } from "../../../../../Answer/index.js";
import {
  type PrismDefinitionsQuery,
  type PrismTermQuery,
  prismDefinitionsQuery,
  prismTermQuery,
} from "../../../../../graphql/index.js";
import readTermKey from "../../../../readTermKey.js";
import Component from "./Neighbourhood.js";

const meta = {
  title: "Lenses/Definitions/TermPage/Neighbourhood",
  component: Component,
} satisfies Meta;

export default meta;

// Drawn from the answer the story fetches, so it takes no args.
type Story = StoryObj;

/** The classes one step from a class of the test graph. */
export const Default: Story = {
  render: () => (
    <DefinitionsSite>
      <Answer<PrismTermQuery>
        query={prismTermQuery}
        variables={{ term: "ds:Component" }}
      >
        {({ ontologyClass }) => (
          <Answer<PrismDefinitionsQuery>
            query={prismDefinitionsQuery}
            variables={{}}
          >
            {({ ontologies }) =>
              ontologyClass ? (
                <Component
                  name="definitions"
                  ontologies={ontologies}
                  term={ontologyClass}
                  termKeys={readTermKey(ontologies)}
                />
              ) : null
            }
          </Answer>
        )}
      </Answer>
    </DefinitionsSite>
  ),
};

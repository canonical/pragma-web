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
import Component from "./PropertyInspector.js";

const meta = {
  title: "Lenses/Definitions/TermPage/PropertyInspector",
  component: Component,
} satisfies Meta;

export default meta;

// Drawn from the answer the story fetches, so it takes no args.
type Story = StoryObj;

/** A property of the test graph, with its domain and range. */
export const Default: Story = {
  render: () => (
    <DefinitionsSite>
      <Answer<PrismTermQuery>
        query={prismTermQuery}
        variables={{ term: "https://ds.canonical.com/tier" }}
      >
        {({ ontologyProperty }) => (
          <Answer<PrismDefinitionsQuery>
            query={prismDefinitionsQuery}
            variables={{}}
          >
            {({ ontologies }) =>
              ontologyProperty ? (
                <Component
                  name="definitions"
                  term={ontologyProperty}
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

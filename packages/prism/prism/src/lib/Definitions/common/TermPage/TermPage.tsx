import type { ReactElement } from "react";
import { Answer } from "../../../Answer/index.js";
import {
  type PrismDefinitionsQuery,
  type PrismTermQuery,
  prismDefinitionsQuery,
  prismTermQuery,
} from "../../../graphql/index.js";
import readTermKey from "../../readTermKey.js";
import {
  ClassInspector,
  Neighbourhood,
  PropertyInspector,
} from "./common/index.js";
import type { TermPageProps } from "./types.js";

const NO_VARIABLES = {};

/**
 * A term's page: the inspector of a class and its neighbourhood, or the
 * inspector of a property; a sentence when the graph has neither. It renders
 * no element of its own, only the inspector it chooses.
 */
export default function TermPage({ name, term }: TermPageProps): ReactElement {
  return (
    <Answer<PrismTermQuery> query={prismTermQuery} variables={{ term }}>
      {({ ontologyClass, ontologyProperty }) => (
        <Answer<PrismDefinitionsQuery>
          query={prismDefinitionsQuery}
          variables={NO_VARIABLES}
        >
          {({ ontologies }) => {
            const termKeys = readTermKey(ontologies);

            if (ontologyClass) {
              return (
                <>
                  <ClassInspector
                    name={name}
                    term={ontologyClass}
                    termKeys={termKeys}
                  />
                  <Neighbourhood
                    name={name}
                    ontologies={ontologies}
                    term={ontologyClass}
                    termKeys={termKeys}
                  />
                </>
              );
            }

            return ontologyProperty ? (
              <PropertyInspector
                name={name}
                term={ontologyProperty}
                termKeys={termKeys}
              />
            ) : (
              <p role="status">
                The graph has no class or property <code>{term}</code>.
              </p>
            );
          }}
        </Answer>
      )}
    </Answer>
  );
}

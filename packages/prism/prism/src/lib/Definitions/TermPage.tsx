import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer } from "../Answer/index.js";
import { LOADING, UNAVAILABLE } from "../EntityLens/constants.js";
import {
  type PrismDefinitionsQuery,
  type PrismTermQuery,
  prismDefinitionsQuery,
  prismTermQuery,
} from "../graphql/index.js";
import Neighbourhood from "./Neighbourhood.js";
import readTermKey from "./readTermKey.js";
import { ClassInspector, PropertyInspector } from "./TermInspector.js";
import type { TermPageProps } from "./types.js";

const NO_VARIABLES = {};

function TermAnswer({
  name,
  term,
  fetchPolicy,
}: TermPageProps & { readonly fetchPolicy: FetchPolicy }): ReactElement {
  const { ontologyClass, ontologyProperty } = useLazyLoadQuery<PrismTermQuery>(
    prismTermQuery,
    { term },
    { fetchPolicy },
  );
  const { ontologies } = useLazyLoadQuery<PrismDefinitionsQuery>(
    prismDefinitionsQuery,
    NO_VARIABLES,
    { fetchPolicy },
  );
  const termKeys = readTermKey(ontologies);

  if (ontologyClass) {
    return (
      <>
        <ClassInspector name={name} term={ontologyClass} termKeys={termKeys} />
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
}

/** A term's page: the inspector of a class or a property, and its neighbourhood. */
export default function TermPage({ name, term }: TermPageProps): ReactElement {
  return (
    <Answer<PrismTermQuery>
      loading={<p>{LOADING}</p>}
      query={prismTermQuery}
      unavailable={<p role="status">{UNAVAILABLE}</p>}
      variables={{ term }}
    >
      {() => (
        <Answer<PrismDefinitionsQuery>
          loading={<p>{LOADING}</p>}
          query={prismDefinitionsQuery}
          unavailable={<p role="status">{UNAVAILABLE}</p>}
          variables={NO_VARIABLES}
        >
          {(fetchPolicy) => (
            <TermAnswer fetchPolicy={fetchPolicy} name={name} term={term} />
          )}
        </Answer>
      )}
    </Answer>
  );
}

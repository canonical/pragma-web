import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer } from "../Answer/index.js";
import { FactValue } from "../Fact/index.js";
import { type PrismFactsQuery, prismFactsQuery } from "../graphql/index.js";
import { FACT_LIMIT, LOADING, UNAVAILABLE } from "./constants.js";
import type { EntityViewProps } from "./types.js";

const componentCssClassName = "prism-entity-facts";

function FactList({
  uri,
  fetchPolicy,
}: EntityViewProps & { readonly fetchPolicy: FetchPolicy }): ReactElement {
  const { node } = useLazyLoadQuery<PrismFactsQuery>(
    prismFactsQuery,
    { uri, first: FACT_LIMIT },
    { fetchPolicy },
  );
  const facts = node?._meta.slots.facts ?? [];

  return facts.length > 0 ? (
    <dl className={componentCssClassName}>
      {facts.map((fact, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two facts may share a name; the place keeps keys unique
        <div key={`${index}:${fact.name}`}>
          <dt>{fact.name}</dt>
          <dd>
            <FactValue fact={fact} />
          </dd>
        </div>
      ))}
    </dl>
  ) : (
    <p>The graph records no facts about this thing.</p>
  );
}

/** The facts view: the properties of a thing worth showing, by name. */
export default function EntityFacts({ uri }: EntityViewProps): ReactElement {
  return (
    <Answer<PrismFactsQuery>
      loading={<p>{LOADING}</p>}
      query={prismFactsQuery}
      unavailable={<p role="status">{UNAVAILABLE}</p>}
      variables={{ uri, first: FACT_LIMIT }}
    >
      {(fetchPolicy) => <FactList fetchPolicy={fetchPolicy} uri={uri} />}
    </Answer>
  );
}

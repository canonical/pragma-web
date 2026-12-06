/**
 * The Definitions lens over the test graph, apart from the lens test site's
 * other lenses: its routes, a page of them drawn in the browser, and the
 * answers its components draw from, for unit tests and stories.
 */

import type { ReactElement, ReactNode } from "react";
import {
  createOperationDescriptor,
  type Environment,
  fetchQuery,
  getRequest,
} from "relay-runtime";
import { definitionsLens } from "../definitions.js";
import {
  type PrismDefinitionsQuery,
  type PrismTermQuery,
  prismDefinitionsQuery,
  prismTermQuery,
} from "../lib/graphql/index.js";
import { createTestEnvironment, GraphSite } from "./graph/index.js";

/** The Definitions lens at `/definitions`, its list route `definitions`. */
export const definitionsRoutes = definitionsLens({
  name: "definitions",
  url: "/definitions",
  lens: { label: "Definitions", order: 1 },
});

/** The providers a Definitions page renders in, its router at `url`. */
export function DefinitionsSite({
  url = "/definitions",
  environment,
  children,
}: {
  readonly url?: string;
  readonly environment?: Environment;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <GraphSite environment={environment} routes={definitionsRoutes} url={url}>
      {children}
    </GraphSite>
  );
}

/** What the term query answers for `term` in the test graph. */
export async function fetchTerm(
  term: string,
): Promise<PrismTermQuery["response"]> {
  const answer = await fetchQuery<PrismTermQuery>(
    createTestEnvironment(),
    prismTermQuery,
    { term },
  ).toPromise();

  if (!answer) throw new Error(`No answer for ${term}`);
  return answer;
}

/** What the definitions query answers in the test graph. */
export async function fetchOntologies(): Promise<
  PrismDefinitionsQuery["response"]["ontologies"]
> {
  const answer = await fetchQuery<PrismDefinitionsQuery>(
    createTestEnvironment(),
    prismDefinitionsQuery,
    {},
  ).toPromise();

  if (!answer) throw new Error("No ontologies");
  return answer.ontologies;
}

/** An environment whose store says the graph has loaded these ontologies. */
export function createOntologiesEnvironment(
  ontologies: PrismDefinitionsQuery["response"]["ontologies"],
): Environment {
  const environment = createTestEnvironment();

  environment.commitPayload(
    createOperationDescriptor(getRequest(prismDefinitionsQuery), {}),
    { ontologies },
  );

  return environment;
}

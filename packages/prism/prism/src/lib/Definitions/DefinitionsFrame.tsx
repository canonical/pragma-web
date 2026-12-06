import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouterState } from "@canonical/router-react";
import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer } from "../Answer/index.js";
import { LOADING, UNAVAILABLE } from "../EntityLens/constants.js";
import {
  type PrismDefinitionsQuery,
  prismDefinitionsQuery,
} from "../graphql/index.js";
import DefinitionsTree from "./DefinitionsTree.js";
import type { DefinitionsFrameProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-definitions";

const NO_VARIABLES = {};

function Tree({
  name,
  term,
  fetchPolicy,
}: {
  readonly name: string;
  readonly term: string;
  readonly fetchPolicy: FetchPolicy;
}): ReactElement {
  const { ontologies } = useLazyLoadQuery<PrismDefinitionsQuery>(
    prismDefinitionsQuery,
    NO_VARIABLES,
    { fetchPolicy },
  );

  return ontologies.length > 0 ? (
    <DefinitionsTree name={name} ontologies={ontologies} term={term} />
  ) : (
    <p>The graph has loaded no ontology.</p>
  );
}

/**
 * The tree of terms beside the page, in the router wrapper of the lens's
 * list and term routes, so it stays mounted, and keeps its scroll, while
 * the reader moves from term to term.
 */
export default function DefinitionsFrame({
  name,
  children,
}: DefinitionsFrameProps): ReactElement {
  const term = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) =>
      match?.kind === "route" && typeof match.params.term === "string"
        ? match.params.term
        : "",
  );

  return (
    <div className={componentCssClassName}>
      <aside className={`${componentCssClassName}-rail`}>
        <Answer<PrismDefinitionsQuery>
          loading={<p>{LOADING}</p>}
          query={prismDefinitionsQuery}
          unavailable={<p role="status">{UNAVAILABLE}</p>}
          variables={NO_VARIABLES}
        >
          {(fetchPolicy) => (
            <Tree fetchPolicy={fetchPolicy} name={name} term={term} />
          )}
        </Answer>
      </aside>
      <div className={`${componentCssClassName}-page`}>{children}</div>
    </div>
  );
}

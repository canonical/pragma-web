import { Link } from "@canonical/router-react";
import { lazy, type ReactElement, Suspense } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer, useIsHydrating } from "../Answer/index.js";
import { LOADING, UNAVAILABLE } from "../EntityLens/constants.js";
import {
  type PrismDefinitionsQuery,
  prismDefinitionsQuery,
} from "../graphql/index.js";
import type { DefinitionsOverviewProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-definitions-overview";

const NO_VARIABLES = {};

// React Flow is imported here only, so it is in the overview's own chunk
// and in no other page's.
const OverviewCanvas = lazy(() => import("./OverviewCanvas.js"));

function Canvas({
  name,
  fetchPolicy,
}: {
  readonly name: string;
  readonly fetchPolicy: FetchPolicy;
}): ReactElement {
  const { ontologies } = useLazyLoadQuery<PrismDefinitionsQuery>(
    prismDefinitionsQuery,
    NO_VARIABLES,
    { fetchPolicy },
  );

  return <OverviewCanvas name={name} ontologies={ontologies} />;
}

/**
 * Every class of every ontology at once, each joined to its superclass. The
 * canvas is drawn in the browser once scripts run; until then, and without
 * them, the page points to the tree, which holds the same classes.
 */
export default function DefinitionsOverview({
  name,
  label,
}: DefinitionsOverviewProps): ReactElement {
  const hydrating = useIsHydrating();
  const fallback = (
    <p>
      The overview is drawn in the browser. Every class is also in the{" "}
      <Link to={name}>tree of {label}</Link>.
    </p>
  );

  return (
    <section
      aria-labelledby={`${componentCssClassName}-heading`}
      className={componentCssClassName}
    >
      <h1 id={`${componentCssClassName}-heading`}>Overview</h1>
      <div className={`${componentCssClassName}-canvas`}>
        {hydrating ? (
          fallback
        ) : (
          <Answer<PrismDefinitionsQuery>
            loading={<p>{LOADING}</p>}
            query={prismDefinitionsQuery}
            unavailable={<p role="status">{UNAVAILABLE}</p>}
            variables={NO_VARIABLES}
          >
            {(fetchPolicy) => (
              <Suspense fallback={<p>{LOADING}</p>}>
                <Canvas fetchPolicy={fetchPolicy} name={name} />
              </Suspense>
            )}
          </Answer>
        )}
      </div>
    </section>
  );
}

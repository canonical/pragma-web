import { lazy, type ReactElement, Suspense, useId } from "react";
import { Answer, LOADING } from "../../../Answer/index.js";
import { LinkByName } from "../../../byName/index.js";
import {
  type PrismDefinitionsQuery,
  prismDefinitionsQuery,
} from "../../../graphql/index.js";
import { useIsHydrating } from "../../../hydration/index.js";
import { OverviewBoundary } from "./common/index.js";
import type { DefinitionsOverviewProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-definitions-overview";

const NO_VARIABLES = {};

// React Flow is imported by the canvas only, loaded here lazily, so it is in
// the overview's own chunk and in no other page's.
const OverviewCanvas = lazy(
  () => import("./common/OverviewCanvas/OverviewCanvas.js"),
);

/**
 * Every class of every ontology at once, each joined to its superclass. The
 * canvas is drawn in the browser once scripts run; until then, and without
 * them, the page points to the tree, which holds the same classes. A graph
 * with no class, or a canvas whose drawing library did not load, gets a
 * sentence saying so.
 */
export default function DefinitionsOverview({
  name,
  label,
  className,
  ...props
}: DefinitionsOverviewProps): ReactElement {
  const hydrating = useIsHydrating();
  const headingId = useId();
  const tree = (
    <LinkByName params={{}} to={name}>
      tree of {label}
    </LinkByName>
  );

  return (
    <section
      aria-labelledby={headingId}
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <h1 id={headingId}>Overview</h1>
      {hydrating ? (
        <p>
          The overview is drawn in the browser. Every class is also in the{" "}
          {tree}.
        </p>
      ) : (
        <Answer<PrismDefinitionsQuery>
          query={prismDefinitionsQuery}
          variables={NO_VARIABLES}
        >
          {({ ontologies }) =>
            ontologies.some(({ classes }) => classes.length > 0) ? (
              <OverviewBoundary
                fallback={
                  <p role="status">
                    The overview could not be drawn: its drawing library did not
                    load. Every class is also in the {tree}.
                  </p>
                }
              >
                <div className="canvas">
                  <Suspense fallback={<p>{LOADING}</p>}>
                    <OverviewCanvas name={name} ontologies={ontologies} />
                  </Suspense>
                </div>
              </OverviewBoundary>
            ) : (
              <p>The graph has loaded no class, so there is nothing to draw.</p>
            )
          }
        </Answer>
      )}
    </section>
  );
}

import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouterState } from "@canonical/router-react";
import type { ReactElement } from "react";
import { Answer } from "../../../Answer/index.js";
import {
  type PrismDefinitionsQuery,
  prismDefinitionsQuery,
} from "../../../graphql/index.js";
import { DefinitionsTree } from "./common/index.js";
import type { DefinitionsFrameProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-definitions-frame";

const NO_VARIABLES = {};

/**
 * The tree of terms beside the page, in the router wrapper of the lens's
 * list and term routes, so it stays mounted, and keeps its scroll, while
 * the reader moves from term to term.
 */
export default function DefinitionsFrame({
  name,
  children,
  className,
  ...props
}: DefinitionsFrameProps): ReactElement {
  const term = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) =>
      match?.kind === "route" && typeof match.params.term === "string"
        ? match.params.term
        : "",
  );

  return (
    <div
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <aside className="rail">
        <Answer<PrismDefinitionsQuery>
          query={prismDefinitionsQuery}
          variables={NO_VARIABLES}
        >
          {({ ontologies }) =>
            ontologies.length > 0 ? (
              <DefinitionsTree
                name={name}
                ontologies={ontologies}
                term={term}
              />
            ) : (
              <p>The graph has loaded no ontology.</p>
            )
          }
        </Answer>
      </aside>
      <div className="page">{children}</div>
    </div>
  );
}

import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouterState } from "@canonical/router-react";
import type { ReactElement } from "react";
import { Answer } from "../../../Answer/index.js";
import {
  type PrismEntityQuery,
  prismEntityQuery,
} from "../../../graphql/index.js";
import { PageHeader } from "../../../PageHeader/index.js";
import { EntityViewsNav } from "./common/index.js";
import type { EntityItemProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-item";

/**
 * What every view of a thing shares, in the router wrapper of the lens's
 * view routes, so it stays mounted while the reader moves between views:
 * the thing's header and, when it has several views, the list of them.
 */
export default function EntityItem({
  name,
  views,
  children,
  className,
  ...props
}: EntityItemProps): ReactElement {
  const current = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) => (match?.kind === "route" ? match.name : ""),
  );
  const uri = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) =>
      match?.kind === "route" && typeof match.params.uri === "string"
        ? match.params.uri
        : "",
  );

  return (
    <article
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <Answer<PrismEntityQuery> query={prismEntityQuery} variables={{ uri }}>
        {({ node }) =>
          node ? (
            <PageHeader node={node} />
          ) : (
            <p role="status">
              Nothing in the graph has the address <code>{uri}</code>.
            </p>
          )
        }
      </Answer>
      {views.length > 1 ? (
        <EntityViewsNav current={current} name={name} uri={uri} views={views} />
      ) : null}
      <div className="view">{children}</div>
    </article>
  );
}

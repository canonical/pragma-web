import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { Link, useRouterState } from "@canonical/router-react";
import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer } from "../Answer/index.js";
import { type PrismEntityQuery, prismEntityQuery } from "../graphql/index.js";
import { PageHeader } from "../PageHeader/index.js";
import { LOADING, UNAVAILABLE } from "./constants.js";
import type { EntityItemProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity";

function EntityHeader({
  uri,
  fetchPolicy,
}: {
  readonly uri: string;
  readonly fetchPolicy: FetchPolicy;
}): ReactElement {
  const { node } = useLazyLoadQuery<PrismEntityQuery>(
    prismEntityQuery,
    { uri },
    { fetchPolicy },
  );

  return node ? (
    <PageHeader node={node} />
  ) : (
    <p role="status">
      Nothing in the graph has the address <code>{uri}</code>.
    </p>
  );
}

/**
 * What every view of a thing shares, in the router wrapper of the lens's
 * view routes, so it stays mounted while the reader moves between views:
 * the thing's header and the list of its views, each a link to its route.
 */
export default function EntityItem({
  name,
  views,
  children,
}: EntityItemProps): ReactElement {
  const route = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) => (match?.kind === "route" ? match.name : ""),
  );
  const uri = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) =>
      match?.kind === "route" && typeof match.params.uri === "string"
        ? match.params.uri
        : "",
  );

  return (
    <article className={componentCssClassName}>
      <Answer<PrismEntityQuery>
        loading={<p>{LOADING}</p>}
        query={prismEntityQuery}
        unavailable={<p role="status">{UNAVAILABLE}</p>}
        variables={{ uri }}
      >
        {(fetchPolicy) => <EntityHeader fetchPolicy={fetchPolicy} uri={uri} />}
      </Answer>
      {views.length > 1 ? (
        <nav aria-label="Views" className={`${componentCssClassName}-views`}>
          <ul>
            {views.map(([key, view]) => {
              const to = `${name}:${key}`;

              return (
                <li key={key}>
                  <Link
                    aria-current={to === route ? "page" : undefined}
                    // The route is the site's, named at run time: the
                    // router's types cannot check it.
                    params={{ uri } as never}
                    to={to as never}
                  >
                    {view.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
      <div className={`${componentCssClassName}-view`}>{children}</div>
    </article>
  );
}

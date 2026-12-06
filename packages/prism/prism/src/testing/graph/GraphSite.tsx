import {
  createMemoryAdapter,
  createRouter,
  type RouteMap,
  route,
} from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import {
  type ComponentType,
  type ReactElement,
  type ReactNode,
  Suspense,
  useMemo,
} from "react";
import { RelayEnvironmentProvider, useLazyLoadQuery } from "react-relay";
import type { Environment } from "relay-runtime";
import {
  Prism,
  type ProjectionOverrides,
  type TextProps,
} from "../../lib/Prism/index.js";
import { siteRoutes } from "../siteRoutes.js";
import createTestEnvironment from "./createTestEnvironment.js";
import { type ThingTestQuery, thingTestQuery } from "./ThingTestQuery.js";

/** The test site's routes, with its search page. */
export const graphSiteRoutes = {
  ...siteRoutes,
  search: route({ url: "/search", content: () => <h1>Search page</h1> }),
} as const;

export interface GraphSiteProps {
  readonly children: ReactNode;
  /** The site's replacements; without them or `Text`, no `Prism` provider. */
  readonly overrides?: ProjectionOverrides;
  /** The site's component for text from the graph. */
  readonly Text?: ComponentType<TextProps>;
  /** Where the router starts. */
  readonly url?: string;
  /** The site's routes; the test site's by default. */
  readonly routes?: RouteMap;
  /** The environment to read from; a fresh one by default. */
  readonly environment?: Environment;
}

/**
 * The providers a page of a Prism site renders inside: the Relay
 * environment over the fixtures, the router of the test site and, with
 * overrides, the Prism provider.
 */
export function GraphSite({
  children,
  overrides,
  Text,
  url = "/plain",
  routes = graphSiteRoutes,
  environment,
}: GraphSiteProps): ReactElement {
  const relay = useMemo(
    () => environment ?? createTestEnvironment(),
    [environment],
  );
  const router = useMemo(
    () =>
      createRouter(routes, {
        adapter: createMemoryAdapter(url),
        context: { environment: relay },
      }),
    [url, relay, routes],
  );
  const page = <Suspense fallback={<p>Loading</p>}>{children}</Suspense>;

  return (
    <RelayEnvironmentProvider environment={relay}>
      <RouterProvider router={router}>
        {overrides || Text ? (
          <Prism overrides={overrides} Text={Text}>
            {page}
          </Prism>
        ) : (
          page
        )}
      </RouterProvider>
    </RelayEnvironmentProvider>
  );
}

export interface ThingProps {
  /** The thing's IRI. */
  readonly id: string;
  /** What to draw with the thing's fragment references. */
  readonly children: (
    node: NonNullable<ThingTestQuery["response"]["node"]>,
  ) => ReactNode;
}

/** Ask the graph for one thing, as a page would, and draw it. */
export function Thing({ id, children }: ThingProps): ReactNode {
  const { node } = useLazyLoadQuery<ThingTestQuery>(thingTestQuery, { id });

  return node ? children(node) : null;
}

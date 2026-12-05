import type {
  AnyRoute,
  RouteMap,
  RouteMiddleware,
  Router,
  RouterDehydratedState,
} from "@canonical/router-core";
import type { ComponentType } from "react";
import type { Environment } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";

/** What the site's root component receives, on the server and in the browser. */
export interface ShellProps<
  TRoutes extends RouteMap = RouteMap,
  TNotFound extends AnyRoute | undefined = AnyRoute | undefined,
> {
  /** The page's router, already holding the matched route. */
  readonly router: Router<TRoutes, TNotFound>;
  /** The page's Relay environment, the one the routes' `warm` fetched into. */
  readonly environment: Environment;
}

export interface RenderPageOptions<
  TRoutes extends RouteMap,
  TNotFound extends AnyRoute | undefined,
> {
  /** The site's route table. */
  readonly routes: TRoutes;
  /** The route rendered, with a 404, for an address no route matches. */
  readonly notFound?: TNotFound;
  /** The site's route middleware, as the browser's router gets it. */
  readonly middleware?: readonly RouteMiddleware[];
  /** The site's root component: its providers around the router's outlet. */
  readonly Shell: ComponentType<ShellProps<TRoutes, TNotFound>>;
  /**
   * The Relay environment of this request, created by the site. The router
   * passes it to every `warm` as `context.environment`.
   */
  readonly environment: Environment;
  /**
   * The HTML page whose script and link tags the response carries: the
   * site's `index.html` as Vite transforms it in development, the built one
   * in production.
   */
  readonly html: string;
}

/**
 * What the server embeds in the page for the browser entry, under
 * `INITIAL_DATA_KEY` from `@canonical/react-ssr/renderer/constants`.
 */
export interface PageData extends Record<string, unknown> {
  /** The router's state, for `createRouter`'s `hydratedState`. */
  readonly router?: RouterDehydratedState<RouteMap>;
  /** The Relay records the routes' `warm` fetched, to seed the store with. */
  readonly records?: RecordMap;
}

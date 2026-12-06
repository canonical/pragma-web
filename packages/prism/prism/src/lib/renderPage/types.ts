import type {
  AnyRoute,
  RouteMap,
  RouteMiddleware,
  Router,
  RouterContext,
  RouterDehydratedState,
} from "@canonical/router-core";
import type { ComponentType } from "react";

/** What the site's root component receives, on the server and in the browser. */
export interface ShellProps<
  TRoutes extends RouteMap = RouteMap,
  TNotFound extends AnyRoute | undefined = AnyRoute | undefined,
> {
  /** The page's router, already holding the matched route. */
  readonly router: Router<TRoutes, TNotFound>;
  /** The router's context, the value every `warm` received. */
  readonly context: RouterContext;
}

/**
 * What the server embeds in the page for the browser entry, under
 * `INITIAL_DATA_KEY` from `@canonical/react-ssr/renderer/constants`.
 */
export type PageData<TData = unknown> = {
  /** The router's state, for `createRouter`'s `hydratedState`. */
  readonly router?: RouterDehydratedState<RouteMap>;
  /** What the site's `data` returned, such as the answers it captured. */
  readonly data?: TData;
};

export interface RenderPageOptions<
  TRoutes extends RouteMap,
  TNotFound extends AnyRoute | undefined,
  TData,
> {
  /** The site's route table. */
  readonly routes: TRoutes;
  /** The route rendered for an address no route matches, or that is malformed. */
  readonly notFound?: TNotFound;
  /**
   * The site's route middleware, the same the browser's router gets, so the
   * server answers as navigation does.
   */
  readonly middleware?: readonly RouteMiddleware[];
  /** The site's root component: its providers around the router's outlet. */
  readonly Shell: ComponentType<ShellProps<TRoutes, TNotFound>>;
  /**
   * The router context of this request, built by the site: what every `warm`
   * receives, such as the request's Relay environment.
   */
  readonly context: RouterContext;
  /**
   * Called once the routes' `warm` has settled: what the browser entry needs
   * to start where the server stopped, such as the answers the request's
   * environment captured. It must be serialisable as JSON.
   */
  readonly data: () => TData;
  /**
   * The HTML page whose script and link tags the response carries: the
   * site's `index.html` as Vite transforms it in development, the built one
   * in production.
   */
  readonly html: string;
}

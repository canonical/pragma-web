import type {
  AnyRoute,
  RouteMap,
  RouterDehydratedState,
  RouterMatch,
} from "@canonical/router-core";

/**
 * How the server answers a request for a URL, as the router decides it.
 *
 * A `redirect` answer is sent as is. A `render` answer carries the HTTP
 * status of the document, the router's match (`null` when nothing matched or
 * the URL was rejected) and the dehydrated router state the page embeds for
 * the client (`null` when the URL was rejected, so the client loads it
 * again).
 */
export type RouteAnswer<
  TRoutes extends RouteMap,
  TNotFound extends AnyRoute | undefined = undefined,
> =
  | {
      readonly kind: "redirect";
      readonly status: number;
      readonly location: string;
    }
  | {
      readonly kind: "render";
      readonly status: number;
      readonly match: Exclude<
        RouterMatch<TRoutes, TNotFound>,
        { readonly kind: "redirect" }
      > | null;
      readonly state: RouterDehydratedState<TRoutes> | null;
    };

import type { RouteAnswer } from "./RouteAnswer.js";
import StatusResponse from "./StatusResponse.js";
import type { AnyRoute, RouteMap, Router } from "./types.js";

/**
 * Decide how the server answers `url`: a redirect, or a document to render
 * with its HTTP status.
 *
 * Only the router's match is consulted, so nothing runs: a static redirect
 * route answers with its redirect, a matched route with 200, the not-found
 * route or no match with 404, a URL whose search the route's schema
 * rejects with that error's status, and a path with malformed
 * percent-encoding with 400. Redirects a route's `warm` decides at
 * request time are `warmRoute`'s to find.
 *
 * Pass a router created without an adapter: a router with one starts loading
 * the URL, and running every `warm`, as soon as it is created.
 *
 * @param router - The application's router, created without an adapter.
 * @param url - The request path with its query string, e.g. `/a/b?x=1`.
 * @returns The answer, with the state the client hydrates from.
 *
 * @example
 * ```ts
 * const answer = resolveRoute(router, getRequestUrl(request));
 * if (answer.kind === "redirect") {
 *   return Response.redirect(answer.location, answer.status);
 * }
 * ```
 */
export default function resolveRoute<
  TRoutes extends RouteMap,
  TNotFound extends AnyRoute | undefined,
>(
  router: Router<TRoutes, TNotFound>,
  url: string,
): RouteAnswer<TRoutes, TNotFound> {
  let match: ReturnType<typeof router.match>;

  try {
    // Every segment must decode, matched by a pattern or not, so a malformed
    // path is a 400 whatever the route map holds.
    decodeURIComponent(url.split(/[?#]/, 1)[0] ?? "");
    match = router.match(url);
  } catch (error) {
    // A path with malformed percent-encoding cannot be matched: a client
    // error, like a search the route's schema rejects.
    if (error instanceof URIError) {
      return { kind: "render", status: 400, match: null, state: null };
    }

    if (!(error instanceof StatusResponse)) throw error;

    return { kind: "render", status: error.status, match: null, state: null };
  }

  if (match && "redirectTo" in match) {
    return {
      kind: "redirect",
      status: match.status,
      location: String(match.redirectTo),
    };
  }

  if (!match) {
    return {
      kind: "render",
      status: 404,
      match: null,
      state: { href: url, kind: "unmatched", routeId: null, status: 404 },
    };
  }

  return {
    kind: "render",
    status: match.status,
    // A generic route map hides which matches are redirects; the one above
    // returned, so this match is a route or the not-found route.
    match: match as Exclude<typeof match, { readonly kind: "redirect" }>,
    state: {
      href: url,
      kind: match.kind,
      routeId: match.kind === "route" ? match.name : null,
      status: match.status,
    },
  };
}

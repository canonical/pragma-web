import { matchPath } from "./pathUtils.js";
import type { RouteAnswer } from "./RouteAnswer.js";
import Redirect from "./RouteRedirect.js";
import StatusResponse from "./StatusResponse.js";
import type { AnyRoute, NavigationContext, RouteMap } from "./types.js";

/**
 * Run the matched route's `warm`, and its wrappers' `warm`, and wait for them,
 * so the data they fetch is ready before the page renders.
 *
 * In the browser the router runs `warm` without waiting for it. On the server
 * the response cannot start until the data is there, so this step waits, with
 * the same arguments the router passes: the wrappers get the URL's raw
 * params, the route its parsed params and search, and every hook the
 * `signal` and `context`.
 *
 * A hook that throws a redirect turns the answer into that redirect, and one
 * that throws a `StatusResponse` or a `Response` changes the document's
 * status; the first such hook in order wins, wrappers before the route. Any
 * other failure is ignored, as the router ignores it: the page renders and
 * the client fetches what is missing. When `signal` aborts first, the answer
 * is returned as it is and the hooks carry on unawaited.
 *
 * @param answer - The answer from `resolveRoute`; a redirect, or a render
 *   with no match, is returned unchanged.
 * @param navigation - The `signal` that bounds the wait, and the `context`
 *   given to the router, passed on to every hook.
 * @returns The answer once every hook has settled or `signal` has aborted.
 *
 * @example
 * ```ts
 * const answer = await warmRoute(resolveRoute(router, url), {
 *   signal: AbortSignal.timeout(5_000),
 *   context,
 * });
 * ```
 */
export default async function warmRoute<
  TRoutes extends RouteMap,
  TNotFound extends AnyRoute | undefined,
>(
  answer: RouteAnswer<TRoutes, TNotFound>,
  navigation: NavigationContext,
): Promise<RouteAnswer<TRoutes, TNotFound>> {
  if (answer.kind === "redirect") return answer;

  const { match, state } = answer;

  // A match always comes with its state; only a rejected URL has neither.
  if (match === null || state === null) return answer;

  const { route, url, params, search } = match;
  const rawParams = matchPath(route.url, url) ?? {};
  const hooks: Array<() => unknown> = [];

  for (const { warm } of route.wrappers) {
    if (warm) hooks.push(() => warm(rawParams, navigation));
  }

  const routeWarm = route.warm;

  if (routeWarm) hooks.push(() => routeWarm(params, search, navigation));

  const settled = Promise.allSettled(
    hooks.map((hook) => Promise.resolve().then(hook)),
  );
  const aborted = new Promise<null>((resolve) => {
    if (navigation.signal.aborted) resolve(null);
    navigation.signal.addEventListener("abort", () => resolve(null), {
      once: true,
    });
  });
  const results = await Promise.race([settled, aborted]);

  for (const result of results ?? []) {
    if (result.status === "fulfilled") continue;

    const thrown: unknown = result.reason;

    if (thrown instanceof Redirect) {
      return { kind: "redirect", status: thrown.status, location: thrown.to };
    }

    if (thrown instanceof StatusResponse || thrown instanceof Response) {
      return {
        ...answer,
        status: thrown.status,
        state: { ...state, status: thrown.status },
      };
    }
  }

  return answer;
}

import { matchPath } from "./pathUtils.js";
import RouteRedirect from "./RouteRedirect.js";
import type {
  AnyRoute,
  NavigationContext,
  RouteParams,
  RouteParamValues,
} from "./types.js";

/** The parts of a match `dispatchWarm` reads. */
interface WarmableMatch {
  readonly route: AnyRoute;
  readonly url: URL;
  readonly params: unknown;
  readonly search: unknown;
}

/**
 * Run a match's wrapper `warm` hooks, outer first, then its route's `warm`.
 *
 * Wrappers are shared across routes and typed as `RouteParamValues`, so they
 * receive the raw string params extracted from the URL; a route's params
 * schema only transforms what the route's own hooks receive. A not-found match
 * may carry a pattern the URL cannot re-match, in which case wrappers receive
 * empty params.
 *
 * A hook that throws synchronously stops the dispatch and the error
 * propagates to the caller, so a synchronous redirect applies at once. Each
 * asynchronous rejection is handed to `onRejection` as it happens. A thrown
 * `Response` with a redirect status (301, 302, 307, 308) and a `Location`
 * is turned into the redirect it describes, on either path.
 *
 * @returns A promise that settles, never rejecting, once every hook started
 *   has settled.
 */
/** A thrown redirect `Response` as the router's own redirect; else as is. */
function toControlFlow(thrown: unknown): unknown {
  if (!(thrown instanceof Response)) return thrown;

  const location = thrown.headers.get("location");
  const { status } = thrown;

  return location &&
    (status === 301 || status === 302 || status === 307 || status === 308)
    ? new RouteRedirect(location, status)
    : thrown;
}

/** Call a hook, rethrowing a synchronous throw as control flow. */
function call(hook: () => void | Promise<void>): Promise<void> {
  let result: void | Promise<void>;

  try {
    result = hook();
  } catch (thrown) {
    throw toControlFlow(thrown);
  }

  return Promise.resolve(result).catch((thrown: unknown) => {
    throw toControlFlow(thrown);
  });
}

export default function dispatchWarm(
  match: WarmableMatch,
  navigation: NavigationContext,
  onRejection: (error: unknown) => void,
): Promise<void> {
  const { route, url, params, search } = match;
  const rawParams = (matchPath(route.url, url) ?? {}) as RouteParamValues;
  const pending: Promise<void>[] = [];

  for (const currentWrapper of route.wrappers) {
    if (currentWrapper.warm) {
      const { warm } = currentWrapper;

      pending.push(call(() => warm(rawParams, navigation)).catch(onRejection));
    }
  }

  if (route.warm) {
    const { warm } = route;

    pending.push(
      call(() =>
        warm(params as RouteParams<string>, search as never, navigation),
      ).catch(onRejection),
    );
  }

  return Promise.all(pending).then(() => undefined);
}

import dispatchWarm from "./dispatchWarm.js";
import type { RouteAnswer } from "./RouteAnswer.js";
import Redirect from "./RouteRedirect.js";
import StatusResponse from "./StatusResponse.js";
import type { AnyRoute, NavigationContext, RouteMap } from "./types.js";

/** The second argument of {@link warmRoute}. */
export interface WarmRouteOptions extends NavigationContext {
  /**
   * Receives each failure that is not a redirect or a status, such as a fetch
   * that failed. The page still renders, and the client fetches what is
   * missing; this is where the server logs it.
   */
  readonly onError?: (error: unknown) => void;
}

/**
 * Run the matched route's `warm`, and its wrappers' `warm`, and wait for them,
 * so the data they fetch is ready before the page renders.
 *
 * The hooks run exactly as the router runs them on navigation, with the same
 * arguments: the wrappers get the URL's raw params, the route its parsed
 * params and search, and every hook the `signal` and `context`. Where the
 * router does not wait for them, this step does.
 *
 * The first redirect, `StatusResponse` or `Response` a hook throws, in the
 * order they happen, decides the answer at once, as it does in the router: a
 * redirect answers with that redirect, and any other status becomes the
 * document's status. A thrown `Response` counts as a redirect only with a
 * `Location` and status 301, 302, 307 or 308, which the shared dispatch
 * turns into one; any other `Response`, a 303 included, is a status. In the
 * browser the router follows a redirect within the application, so an
 * absolute target navigates to its path on this site. Other failures go to
 * `onError`. When `signal` aborts first, the answer is
 * returned as it stands and the remaining hooks carry on unawaited.
 *
 * @param answer - The answer from `resolveRoute`; a redirect, or a render
 *   with no match, is returned unchanged.
 * @param options - The `signal` that bounds the wait and the `context` given
 *   to the router, both passed on to every hook, and `onError`.
 * @returns The answer once every hook has settled, one has decided it, or
 *   `signal` has aborted.
 *
 * @example
 * ```ts
 * const answer = await warmRoute(resolveRoute(router, url), {
 *   signal: AbortSignal.timeout(5_000),
 *   context,
 *   onError: (error) => console.warn("Data for the page failed", error),
 * });
 * ```
 */
export default async function warmRoute<
  TRoutes extends RouteMap,
  TNotFound extends AnyRoute | undefined,
>(
  answer: RouteAnswer<TRoutes, TNotFound>,
  { signal, context, onError }: WarmRouteOptions,
): Promise<RouteAnswer<TRoutes, TNotFound>> {
  if (answer.kind === "redirect") return answer;

  const { match, state } = answer;

  // A match always comes with its state; only a rejected URL has neither.
  if (match === null || state === null) return answer;

  /** Turn a thrown value into the answer it decides, or `null`. */
  const decide = (thrown: unknown): RouteAnswer<TRoutes, TNotFound> | null => {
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

    onError?.(thrown);

    return null;
  };

  let decided: RouteAnswer<TRoutes, TNotFound> | null = null;
  let settleDecided: () => void = () => {};
  const decidedEarly = new Promise<void>((resolve) => {
    settleDecided = resolve;
  });
  const onRejection = (thrown: unknown): void => {
    const decision = decide(thrown);

    if (decision && !decided) {
      decided = decision;
      settleDecided();
    }
  };

  let settled: Promise<void>;

  try {
    settled = dispatchWarm(match, { signal, context }, onRejection);
  } catch (thrown) {
    return decide(thrown) ?? answer;
  }

  const aborted = new Promise<void>((resolve) => {
    if (signal.aborted) resolve();
    signal.addEventListener("abort", () => resolve(), { once: true });
  });

  await Promise.race([settled, decidedEarly, aborted]);

  return decided ?? answer;
}

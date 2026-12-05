/**
 * The demo authentication guard: which paths are protected, and where an
 * unauthenticated request for one should go instead.
 *
 * It is route middleware: it wraps a protected route's `warm`, which throws
 * the redirect. The server's page step waits for `warm` before it renders,
 * so a hard `GET /account` and an in-app navigation to it get the same
 * answer.
 *
 * WHAT "AUTHENTICATION" MEANS HERE. `?auth=1`, and nothing else — the demo the
 * application scaffold ships, which `LoginPage` tells the reader about in so
 * many words. It protects nothing and is not meant to; it exists so the route
 * middleware, the redirect, and the login round trip are wired and exercised
 * before anything real is put behind them. Replace `hasDemoAuth` when there is
 * a real session to read and the rest of this file still holds.
 */

import type { RouteMiddleware } from "@canonical/router-core";
import { redirect } from "@canonical/router-core";

/** The paths the guard covers. */
const protectedPaths = new Set(["/account"]);

/** The demo credential: `?auth=1` on the request. */
function hasDemoAuth(search: unknown): boolean {
  const authValue = (search as Record<string, unknown>)?.auth;

  return authValue === "1";
}

/**
 * Route middleware enforcing the same rule during client navigation, where
 * there is no HTTP response to redirect and the router's own `redirect()` is
 * the mechanism.
 */
export function withAuth(loginPath: string): RouteMiddleware {
  return (currentRoute) => {
    if (!protectedPaths.has(currentRoute.url)) {
      return currentRoute;
    }

    const currentWarm = currentRoute.warm;

    return {
      ...currentRoute,
      warm: (params, search, navigation) => {
        if (!hasDemoAuth(search)) {
          const from = currentRoute.render(params);

          redirect(`${loginPath}?from=${encodeURIComponent(from)}`, 302);
        }

        return currentWarm?.(params, search, navigation);
      },
    };
  };
}

// @vitest-environment node

/**
 * The guard as the server meets it: the page step resolves the route and
 * waits for its `warm` before rendering, so a hard request for a protected
 * page is redirected exactly as an in-app navigation to it is.
 */

import { createRouter, resolveRoute, warmRoute } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import { offlineContext } from "#lib/router";
import { appRoutes, middleware, notFoundRoute } from "../../routes.js";

const answer = (url: string) =>
  warmRoute(
    resolveRoute(
      createRouter(appRoutes, {
        middleware,
        notFound: notFoundRoute,
        context: offlineContext,
      }),
      url,
    ),
    { signal: new AbortController().signal, context: offlineContext },
  );

describe("withAuth", () => {
  it("sends an unauthenticated request for a protected path to the login page", async () => {
    expect(await answer("/account")).toEqual({
      kind: "redirect",
      status: 302,
      location: "/login?from=%2Faccount",
    });
  });

  it("lets an authenticated request through", async () => {
    expect((await answer("/account?auth=1")).kind).toBe("render");
  });

  it("leaves unprotected paths alone", async () => {
    expect((await answer("/login")).kind).toBe("render");
  });

  it("does not accept an auth value other than the demo one", async () => {
    expect((await answer("/account?auth=0")).kind).toBe("redirect");
    expect((await answer("/account?auth=true")).kind).toBe("redirect");
  });
});

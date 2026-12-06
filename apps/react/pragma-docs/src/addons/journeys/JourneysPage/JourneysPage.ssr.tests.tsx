/**
 * The page renders its lens marker server-side even with no data, so a
 * cold render can never take the canvas down (the entry.tests precedent).
 */

import { HeadProvider } from "@canonical/react-head";
import { RouterProvider } from "@canonical/router-react";
import { renderToString } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { createStaticRouter } from "#lib/router";
import { createTestEnvironment } from "#testing";
import formatDocumentTitle from "../../../formatDocumentTitle.js";
import { appRoutes, notFoundRoute } from "../../../routes.js";
import JourneysPage from "./JourneysPage.js";

describe("JourneysPage SSR", () => {
  it("renders the lens marker and the fallback without throwing", () => {
    const fetchFn = vi.fn(() => new Promise<never>(() => {})) as ReturnType<
      typeof vi.fn
    > &
      FetchFunction;
    const html = renderToString(
      <HeadProvider titleTemplate={formatDocumentTitle}>
        <RelayEnvironmentProvider
          environment={createTestEnvironment({ records: undefined, fetchFn })}
        >
          <RouterProvider
            router={createStaticRouter(appRoutes, "/journeys", {
              notFound: notFoundRoute,
            })}
          >
            <JourneysPage params={{}} />
          </RouterProvider>
        </RelayEnvironmentProvider>
      </HeadProvider>,
    );

    expect(html).toContain('id="lens-journeys-title"');
    expect(html).toContain('data-view="journeys"');
  });
});

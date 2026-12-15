/**
 * Shared harness for the catalog's warm-store tests: the REAL
 * `ComponentsCatalogPage` under the real provider stack — Relay
 * environment (seeded or cold), `HeadProvider`, and a static router over
 * the REAL app routes, because catalog cards render router-react `Link`s
 * whose hrefs must come from the actual `componentEntity` codec.
 *
 * Lives in `__fixtures__` beside the captured record maps: imported by
 * tests, never collected as one.
 */

import { HeadProvider } from "@canonical/react-head";
import { createMemoryAdapter, createRouter } from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import type { ReactElement } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { createStaticRouter, offlineContext } from "#lib/router";
import { createTestEnvironment } from "#testing";
import formatDocumentTitle from "../../../formatDocumentTitle.js";
import { appRoutes, notFoundRoute } from "../../../routes.js";
import { ComponentsCatalogPage } from "../ComponentsCatalogPage/index.js";

/**
 * Contention insurance (fix-pass F3): these tests mount the full provider
 * stack + static router, which can overrun the 5s default under heavy
 * parallel machine load. Per-test only — the config default stands.
 */
export const HARNESS_TEST_TIMEOUT_MS = 15_000;

export interface CatalogPageOptions {
  /** The address the router stands on (its search carries the filters). */
  readonly url?: string;
  /**
   * A memory-adapter router instead of the static one, for tests that
   * change the search params (a static router cannot). Its route `warm`s
   * read the page's own environment, so a warm store stays offline.
   */
  readonly interactive?: boolean;
}

/**
 * The catalog page over an environment seeded with `records` (`undefined`
 * = cold store). The page owns its Suspense/ErrorBoundary; the router
 * exists for `Link` context and the filter's search params only (no
 * Outlet — the Shell stays out of component tests).
 */
export const catalogPage = (
  records: RecordMap | undefined,
  fetchFn: FetchFunction,
  { url = "/components", interactive = false }: CatalogPageOptions = {},
): ReactElement => {
  const environment = createTestEnvironment({ records, fetchFn });
  return (
    <HeadProvider titleTemplate={formatDocumentTitle}>
      <RelayEnvironmentProvider environment={environment}>
        <RouterProvider
          router={
            interactive
              ? createRouter(appRoutes, {
                  adapter: createMemoryAdapter(url),
                  context: { ...offlineContext, environment },
                  notFound: notFoundRoute,
                })
              : createStaticRouter(appRoutes, url, {
                  notFound: notFoundRoute,
                })
          }
        >
          <ComponentsCatalogPage />
        </RouterProvider>
      </RelayEnvironmentProvider>
    </HeadProvider>
  );
};

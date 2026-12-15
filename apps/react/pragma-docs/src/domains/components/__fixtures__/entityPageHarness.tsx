/**
 * Shared harness for the entity view's warm-store tests: the REAL
 * `ComponentEntityPage` under the real provider stack (Relay environment
 * seeded — or not — plus `HeadProvider`) and a static router over the real
 * app routes, because parts and family members render router-react `Link`s
 * whose hrefs come from the actual `componentEntity` codec. Every section
 * test exercises the exact fragment fan-out production renders.
 *
 * Lives in `__fixtures__` beside the captured record maps: imported by
 * tests, never collected as one.
 */

import { HeadProvider } from "@canonical/react-head";
import { RouterProvider } from "@canonical/router-react";
import type { ReactElement } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { createStaticRouter } from "#lib/router";
import { createTestEnvironment } from "#testing";
import formatDocumentTitle from "../../../formatDocumentTitle.js";
import { appRoutes, notFoundRoute } from "../../../routes.js";
import { ComponentEntityPage } from "../ComponentEntityPage/index.js";

/** The two captured exemplars' URIs. */
export const BUTTON_URI = "ds:global.component.button";
export const CARD_URI = "ds:global.component.card";
export const ICON_BUTTON_URI = "ds:global.component.icon_button";
export const CARD_HEADER_URI = "ds:global.subcomponent.card-header";

/**
 * The entity page at `uri` over an environment seeded with `records`
 * (`undefined` = cold store). The page owns its Suspense/ErrorBoundary, so
 * the harness adds none; the router exists for `Link` context only.
 */
export const entityPageAt = (
  uri: string,
  records: RecordMap | undefined,
  fetchFn: FetchFunction,
): ReactElement => (
  <HeadProvider titleTemplate={formatDocumentTitle}>
    <RelayEnvironmentProvider
      environment={createTestEnvironment({ records, fetchFn })}
    >
      <RouterProvider
        router={createStaticRouter(
          appRoutes,
          `/components/${encodeURIComponent(uri)}`,
          { notFound: notFoundRoute },
        )}
      >
        <ComponentEntityPage params={{ uri }} />
      </RouterProvider>
    </RelayEnvironmentProvider>
  </HeadProvider>
);

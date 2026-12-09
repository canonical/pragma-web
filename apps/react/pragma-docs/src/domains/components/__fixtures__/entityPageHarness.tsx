/**
 * Shared harness for the entity view's warm-store tests: the REAL
 * `ComponentEntityPage` under the real provider stack (Relay environment
 * seeded — or not — plus `HeadProvider`), so every section test exercises
 * the exact fragment fan-out production renders. No router: the entity view
 * renders no `Link`s in v1 (ruling R5 keeps relations chip-free).
 *
 * Lives in `__fixtures__` beside the captured record maps: imported by
 * tests, never collected as one.
 */

import { HeadProvider } from "@canonical/react-head";
import type { ReactElement } from "react";
import { RelayEnvironmentProvider, useLazyLoadQuery } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import type { ComponentEntityQuery } from "#relay/__generated__/ComponentEntityQuery.graphql.js";
import query from "#relay/__generated__/ComponentEntityQuery.graphql.js";
import { createTestEnvironment } from "#testing";
import formatDocumentTitle from "../../../formatDocumentTitle.js";
import { ComponentEntityPage } from "../ComponentEntityPage/index.js";
import { EntityAside } from "../EntityAside/index.js";

/** The two captured exemplars' URIs. */
export const BUTTON_URI = "ds:global.component.button";
export const CARD_URI = "ds:global.component.card";

function AsideFixture({ uri }: { uri: string }) {
  const data = useLazyLoadQuery<ComponentEntityQuery>(query, {
    uri,
    count: 24,
  });
  return data.component && <EntityAside component={data.component} />;
}

export const entityAsideAt = (
  uri: string,
  records: RecordMap,
  fetchFn: FetchFunction,
): ReactElement => (
  <RelayEnvironmentProvider
    environment={createTestEnvironment({ records, fetchFn })}
  >
    <AsideFixture uri={uri} />
  </RelayEnvironmentProvider>
);

/**
 * The entity page at `uri` over an environment seeded with `records`
 * (`undefined` = cold store). The page owns its Suspense/ErrorBoundary, so
 * the harness adds none.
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
      <ComponentEntityPage params={{ uri }} />
    </RelayEnvironmentProvider>
  </HeadProvider>
);

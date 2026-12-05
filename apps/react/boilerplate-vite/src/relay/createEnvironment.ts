import { Environment, RecordSource, Store } from "relay-runtime";
import { createHydratedReplayExecutor } from "relay-runtime-network";
import createNetwork from "./createNetwork.js";
import type { ReplayRecords } from "./types.js";

/**
 * The page's Relay environment in the browser: one per page. The router gets
 * it as `context`, so each route's `warm` fetches into the store the page
 * renders from.
 *
 * With `records` (the responses the server captured), the first operations
 * are answered from them, once each, by the library's hydrated replay
 * executor, so the first render fetches nothing; anything else goes to the
 * endpoint, or to the mock schema without one.
 */
export default function createEnvironment({
  graphqlUrl,
  records,
}: {
  readonly graphqlUrl?: string;
  readonly records?: ReplayRecords;
}): Environment {
  return new Environment({
    network: createNetwork({
      graphqlUrl,
      executor: records
        ? (transport) =>
            createHydratedReplayExecutor({
              source: records,
              consume: true,
              missPolicy: "fallback",
              fallback: transport,
            })
        : undefined,
    }),
    store: new Store(new RecordSource()),
  });
}

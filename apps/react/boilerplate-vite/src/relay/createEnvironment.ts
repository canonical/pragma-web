import { Environment, RecordSource, Store } from "relay-runtime";
import {
  createHydratedReplayExecutor,
  type RelayFetchExecutor,
} from "relay-runtime-network";
import createNetwork from "./createNetwork.js";
import { rememberServerAnswers } from "./serverAnswers.js";
import type { ReplayRecords } from "./types.js";

/**
 * The page's Relay environment in the browser: one per page. The router gets
 * it as `context`, so each route's `warm` fetches into the store the page
 * renders from.
 *
 * With `records` (the responses the server captured), the first operations
 * are answered from them, once each, by the library's hydrated replay
 * executor, so the first render fetches nothing; anything else, and
 * everything once `replayUntil` aborts, goes to the endpoint, or to the mock
 * schema without one. `hasServerAnswer` tells a page which queries the server
 * rendered, so its hydration pass renders the same.
 */
export default function createEnvironment({
  graphqlUrl,
  records,
  replayUntil,
}: {
  readonly graphqlUrl?: string;
  readonly records?: ReplayRecords;
  /**
   * Ends the replay when it aborts (the entry aborts it on the first
   * navigation): later operations go to the network, never to a server
   * answer left unused.
   */
  readonly replayUntil?: AbortSignal;
}): Environment {
  const environment = new Environment({
    network: createNetwork({
      graphqlUrl,
      executor: records
        ? (transport) => {
            let replay: RelayFetchExecutor | null =
              createHydratedReplayExecutor({
                source: records,
                consume: true,
                missPolicy: "fallback",
                fallback: transport,
              });
            // Drop the unused records with the executor once replay ends.
            replayUntil?.addEventListener(
              "abort",
              () => {
                replay = null;
              },
              { once: true },
            );

            return Object.assign(
              (context: Parameters<RelayFetchExecutor>[0]) =>
                replay && !replayUntil?.aborted
                  ? replay(context)
                  : transport(context),
              { descriptor: transport.descriptor },
            );
          }
        : undefined,
    }),
    store: new Store(new RecordSource()),
  });

  if (records) rememberServerAnswers(environment, records);

  return environment;
}

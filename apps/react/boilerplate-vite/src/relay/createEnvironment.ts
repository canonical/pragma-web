import {
  Environment,
  type FetchFunction,
  type GraphQLResponse,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import fetchLocally from "./fetchLocally.js";
import type { StoreRecords } from "./types.js";

/**
 * Posts each operation to `graphqlUrl` as JSON. Add headers here (an
 * authorisation token, say) when the endpoint needs them.
 *
 * Relay cancels a request by unsubscribing, which aborts it. A response that
 * is not 2xx fails the operation with its status.
 */
function postTo(graphqlUrl: string): FetchFunction {
  return (operation, variables) =>
    Observable.create<GraphQLResponse>((sink) => {
      const controller = new AbortController();

      fetch(graphqlUrl, {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          query: operation.text,
          operationName: operation.name,
          variables,
        }),
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(
              `The GraphQL endpoint ${graphqlUrl} answered ${response.status} ${response.statusText}`,
            );
          }

          sink.next((await response.json()) as GraphQLResponse);
          sink.complete();
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) sink.error(error as Error);
        });

      return () => controller.abort();
    });
}

/**
 * Create the page's Relay environment: one per request on the server, one per
 * page in the browser. The router gets it as `context`, so each route's `warm`
 * fetches into the store the page renders from.
 *
 * @param options.graphqlUrl - The endpoint operations are posted to; without
 *   one they run in-process against the mock schema. On the server it must
 *   be absolute; in the browser a path such as `/graphql` also works.
 * @param options.records - The store to start from, as `readRecords` took
 *   it on the server, so the browser fetches nothing again.
 */
export default function createEnvironment({
  graphqlUrl,
  records,
}: {
  readonly graphqlUrl?: string;
  readonly records?: StoreRecords;
}): Environment {
  return new Environment({
    network: Network.create(graphqlUrl ? postTo(graphqlUrl) : fetchLocally),
    store: new Store(RecordSource.create(records)),
  });
}

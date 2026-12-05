import {
  Environment,
  type FetchFunction,
  type GraphQLResponse,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import type { StoreRecords } from "./StoreRecords.js";

/** Options for {@link createEnvironment}. */
export type CreateEnvironmentOptions = {
  /**
   * The store to start from, as `readRecords` took it on the server. The
   * client renders its first pass from these records, so it fetches nothing
   * the server already fetched.
   */
  readonly records?: StoreRecords;
} & (
  | {
      /**
       * The GraphQL endpoint every operation is posted to, as JSON:
       * `{ query, operationName, variables }`. On the server it must be an
       * absolute URL, since there is no page to resolve a path against; in
       * the browser a path such as `/graphql` resolves against the page.
       */
      readonly graphqlUrl: string;
    }
  | {
      /**
       * Runs every operation instead of an endpoint, for an application that
       * executes its schema in-process or reaches its server another way.
       */
      readonly fetchFunction: FetchFunction;
    }
);

/**
 * Posts each operation's text and variables to `graphqlUrl` as JSON.
 *
 * Relay passes a fetch function no signal; it cancels a request by
 * unsubscribing from the observable the function returns, which aborts the
 * HTTP request here. A response that is not 2xx fails the operation with its
 * status, rather than with whatever its body fails to parse as.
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
 * Create a Relay environment: a network and a store.
 *
 * Create one per request on the server, so no data crosses from one request
 * to another, and one per page in the browser, started from the records the
 * server took. Hand it to the router as `context`, so a route's `warm` fetches
 * into the store the page renders from.
 *
 * @param options - Where operations go, and the records to start from.
 * @returns A new environment.
 *
 * @example
 * ```ts
 * const environment = createEnvironment({
 *   graphqlUrl: initialData.graphqlUrl,
 *   records: initialData.relay?.records,
 * });
 * ```
 */
export function createEnvironment(
  options: CreateEnvironmentOptions,
): Environment {
  const fetchFunction =
    "graphqlUrl" in options
      ? postTo(options.graphqlUrl)
      : options.fetchFunction;

  return new Environment({
    network: Network.create(fetchFunction),
    store: new Store(RecordSource.create(options.records)),
  });
}

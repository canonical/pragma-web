import { Environment, RecordSource, Store } from "relay-runtime";
import {
  createReplayCollector,
  type RelayFetchMiddleware,
  RelayNetworkError,
} from "relay-runtime-network";
import createNetwork from "./createNetwork.js";
import getDataID from "./getDataID.js";
import type { ReplayRecords } from "./types.js";

/**
 * Marks the server's own requests to the graph, which logs `ssr` or `client`
 * from it: that is how the end-to-end suite proves a server-rendered page
 * made no request from the browser.
 */
const SSR_HEADERS = { "x-pragma-ssr": "1" } as const;

/**
 * Fails an answer that carries `errors` or no data, as a failed status
 * already fails: Relay writes nothing from it into the store, the route's
 * `warm` reports it, and the page renders its loading state. The browser,
 * with no record for it, then fetches it itself. The upstream error text
 * stays out of the message, so it never reaches the page.
 */
const failOnPartialAnswer: RelayFetchMiddleware = (next) => async (context) => {
  const output = await next(context);
  const { data, errors } = output.payload as {
    readonly data?: unknown;
    readonly errors?: unknown;
  };

  if (
    data === undefined ||
    data === null ||
    (Array.isArray(errors) ? errors.length > 0 : errors != null)
  ) {
    throw new RelayNetworkError(
      `The GraphQL endpoint answered ${context.operation.name} with errors`,
      { category: "graphql" },
    );
  }

  return output;
};

/**
 * The Relay environment of one server request. Only a complete answer, with
 * data and no `errors`, reaches the store, and the library's replay collector
 * captures each one. `readRecords` returns them, which is all that crosses to
 * the browser: only what the page's operations fetched, never the whole
 * store, and of each answer only its `data`, never its `extensions`.
 */
export default function createServerEnvironment({
  graphqlUrl,
}: {
  readonly graphqlUrl: string;
}): { readonly environment: Environment; readRecords(): ReplayRecords } {
  const collector = createReplayCollector();

  return {
    environment: new Environment({
      getDataID,
      network: createNetwork({
        graphqlUrl,
        headers: SSR_HEADERS,
        middleware: (next) => collector.middleware(failOnPartialAnswer(next)),
      }),
      store: new Store(new RecordSource()),
    }),
    readRecords: () =>
      collector.getRecords().map((record) => ({
        // What the browser's replay matches an operation on, and its data.
        operation: record.operation,
        variables: record.variables,
        cacheConfig: record.cacheConfig,
        status: record.status,
        payload: { data: record.payload.data },
      })),
  };
}

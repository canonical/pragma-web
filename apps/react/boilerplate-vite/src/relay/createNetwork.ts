import {
  type FetchFunction,
  type GraphQLResponse,
  Network,
  Observable,
} from "relay-runtime";
import {
  createFetchPipeline,
  httpExecutor,
  type RelayFetchExecutor,
  type RelayFetchMiddleware,
  RelayNetworkError,
  urlMiddleware,
} from "relay-runtime-network";
import localExecutor from "./localExecutor.js";

/** Options for {@link createNetwork}. */
export interface CreateNetworkOptions {
  /**
   * The endpoint operations are posted to; without one they run against the
   * mock schema. On the server it must be absolute; in the browser a path
   * such as `/graphql` also works.
   */
  readonly graphqlUrl: string | undefined;
  /** Wraps the transport, e.g. to answer from replay records first. */
  readonly executor?: (transport: RelayFetchExecutor) => RelayFetchExecutor;
  /**
   * Runs first, around the endpoint's own checks, so it sees only answers
   * that passed them, e.g. a replay collector's middleware.
   */
  readonly middleware?: RelayFetchMiddleware;
}

/**
 * A non-2xx answer fails the operation with the library's typed error, even
 * when its body is JSON. (A body that is not JSON already does, from
 * `httpExecutor`.)
 */
const failOnHttpError: RelayFetchMiddleware = (next) => async (context) => {
  const output = await next(context);

  if (output.status !== null && output.status >= 400) {
    throw new RelayNetworkError(
      `The GraphQL endpoint answered HTTP ${output.status}`,
      { category: "http", status: output.status },
    );
  }

  return output;
};

/**
 * The network of one environment, built with `relay-runtime-network`:
 * `httpExecutor` and `urlMiddleware` for an endpoint, `localGraphExecutor`
 * for the mock schema. Add headers or authentication here, as middleware
 * (`headersMiddleware`, `authMiddleware`; see the library's README), and
 * build one network per request on the server, as its SSR recipe says.
 *
 * Relay cancels an operation by unsubscribing; the library's pipeline
 * returns a promise and takes its abort signal from `getSignal`, so each
 * operation gets its own signal here, aborted on unsubscribe.
 */
export default function createNetwork({
  graphqlUrl,
  executor = (transport) => transport,
  middleware,
}: CreateNetworkOptions): ReturnType<typeof Network.create> {
  const signals = new WeakMap<object, AbortSignal>();
  const fetchGraphQL = createFetchPipeline({
    executor: executor(graphqlUrl ? httpExecutor() : localExecutor),
    middlewares: [
      ...(middleware ? [middleware] : []),
      ...(graphqlUrl
        ? [urlMiddleware({ url: graphqlUrl }), failOnHttpError]
        : []),
    ],
    getSignal: (_operation, _variables, cacheConfig) =>
      signals.get(cacheConfig),
  });

  const fetchFunction: FetchFunction = (operation, variables, cacheConfig) =>
    Observable.create<GraphQLResponse>((sink) => {
      const controller = new AbortController();
      const config = { ...cacheConfig };
      signals.set(config, controller.signal);

      fetchGraphQL(operation, variables, config)
        .then((response) => {
          sink.next(response as GraphQLResponse);
          sink.complete();
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) sink.error(error as Error);
        });

      return () => controller.abort();
    });

  return Network.create(fetchFunction);
}

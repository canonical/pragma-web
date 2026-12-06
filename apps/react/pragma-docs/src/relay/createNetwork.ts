import {
  type FetchFunction,
  type GraphQLResponse,
  Network,
  Observable,
} from "relay-runtime";
import {
  createFetchPipeline,
  headersMiddleware,
  httpExecutor,
  persistedQueryMiddleware,
  type RelayFetchExecutor,
  type RelayFetchMiddleware,
  RelayNetworkError,
  urlMiddleware,
} from "relay-runtime-network";

/** Options for {@link createNetwork}. */
export interface CreateNetworkOptions {
  /**
   * The endpoint operations are posted to. On the server it must be
   * absolute; in the browser a path such as `/graphql` also works.
   */
  readonly graphqlUrl: string;
  /** Headers stamped onto every request, such as the server's own mark. */
  readonly headers?: Readonly<Record<string, string>>;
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
 * `httpExecutor`.) The message carries the status, never the body.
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
 * The network of one environment, built with `relay-runtime-network`.
 *
 * `persistedQueryMiddleware` writes the request body: the pipeline's
 * envelope starts with `body: null`, and our compiled artifacts carry no
 * persisted ids, so the full-text fallback always fires. `headersMiddleware`
 * sits before it, on the default `"set"` strategy, so it leaves the body's
 * content type alone.
 *
 * Relay cancels an operation by unsubscribing; the library's pipeline
 * returns a promise and takes its abort signal from `getSignal`, so each
 * operation gets its own signal here, aborted on unsubscribe.
 */
export default function createNetwork({
  graphqlUrl,
  headers,
  executor = (transport) => transport,
  middleware,
}: CreateNetworkOptions): ReturnType<typeof Network.create> {
  const signals = new WeakMap<object, AbortSignal>();
  const fetchGraphQL = createFetchPipeline({
    executor: executor(httpExecutor()),
    middlewares: [
      ...(middleware ? [middleware] : []),
      urlMiddleware({ url: graphqlUrl }),
      failOnHttpError,
      ...(headers ? [headersMiddleware({ headers: { ...headers } })] : []),
      persistedQueryMiddleware({ fallbackToFullText: true, mode: "manifest" }),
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

import { spellQueryKey } from "../query/index.js";
import type { SourceDelivery, SourcePage } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import copyCapabilities from "./copyCapabilities.js";
import resolveErrorDelivery from "./resolveErrorDelivery.js";
import type {
  QueryObservation,
  QuerySourceConfig,
  Source,
  SourceRequest,
} from "./types.js";

/**
 * Create a source over an observable query client such as TanStack Query.
 * Each request attaches one observer to the query keyed by its canonical
 * query and window, so two requests for the same query share the client's
 * cache entry; a cached page is delivered at attach time, and every later
 * observation — a refetch, an invalidation, a store write — is delivered
 * too. Releasing detaches the observer and leaves the cache alone. What the
 * cache already holds for a request — a page, or the error it last ended
 * with — is also read without a fetch.
 *
 * A query whose fetch was forbidden delivers no success, in that request or
 * a later one, until a fetch of it completes: a write into its cache, such
 * as an optimistic update, is no grant of access.
 *
 * Unchanged observations are recognised by reference, so the client must
 * hand back the same `data` reference while the payload has not changed.
 *
 * @note Impure: remembers the pages a fetch was forbidden for, and each
 * request subscribes to the query client.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createQuerySource<TRow extends object = RowRecord>(
  config: QuerySourceConfig<TRow>,
): Source<TRow> {
  const capabilities = copyCapabilities(config.capabilities);
  /**
   * The queries a fetch was forbidden for, by their canonical key: their
   * rows stay withdrawn until a fetch of the query completes.
   */
  const forbidden = new Set<string>();

  /**
   * Make one request's observer, which fetches nothing until it is
   * subscribed to, and the reading of what it observes: a delivery, or null
   * while there is nothing the reader may see.
   */
  const observeQuery = (request: SourceRequest) => {
    const key = spellQueryKey(request);
    /** The forbidden mark this request's query is kept under. */
    const mark = JSON.stringify([key, request.facets]);
    return {
      observer: config.createObserver({
        queryKey: [...config.queryKey, key, request.facets],
        queryFn: async () => {
          const page = await config.fetchPage(request);
          // A fetch of the query completed: the reader may see it again.
          forbidden.delete(mark);
          return page;
        },
      }),
      readObservation(
        observation: QueryObservation<SourcePage<TRow>>,
      ): SourceDelivery<TRow> | null {
        const { status, data, error } = observation;
        if (status === "error") {
          const answer = resolveErrorDelivery(error, config.isForbidden);
          if (answer.status === "forbidden") {
            forbidden.add(mark);
          }
          return answer;
        }
        // Pending, the coordinator already shows the request as in flight.
        return status === "pending" || data === undefined || forbidden.has(mark)
          ? null
          : { status: "succeeded", page: data };
      },
    };
  };

  return {
    capabilities,
    ...(config.listRefusals === undefined
      ? {}
      : { listRefusals: config.listRefusals }),
    readDelivery(request) {
      const { observer, readObservation } = observeQuery(request);
      try {
        return readObservation(observer.getCurrentResult());
      } finally {
        observer.destroy();
      }
    },
    execute(request, deliver) {
      const { observer, readObservation } = observeQuery(request);
      /** The last observation delivered, so an unchanged one is not repeated. */
      let delivered: QueryObservation<SourcePage<TRow>> | null = null;

      const push = (observation: QueryObservation<SourcePage<TRow>>): void => {
        if (
          delivered?.status === observation.status &&
          (observation.status === "error"
            ? delivered.error === observation.error
            : delivered.data === observation.data)
        ) {
          return;
        }
        const delivery = readObservation(observation);
        if (delivery !== null) {
          delivered = observation;
          deliver(delivery);
        }
      };

      const unsubscribe = observer.subscribe(push);
      push(observer.getCurrentResult());
      return () => {
        unsubscribe();
        observer.destroy();
      };
    },
    ...(config.runAction === undefined ? {} : { runAction: config.runAction }),
  };
}

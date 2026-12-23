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

/** What an answer rests on: the page itself, or the error behind it. */
const readBasis = <TRow extends object>(
  delivery: SourceDelivery<TRow>,
): unknown => {
  switch (delivery.status) {
    case "succeeded":
      return delivery.page;
    case "forbidden":
      return delivery.cause;
    case "failed":
      return delivery.failure.cause;
  }
};

/** Whether two answers say the same thing of the same page or error. */
const isSameAnswer = <TRow extends object>(
  a: SourceDelivery<TRow>,
  b: SourceDelivery<TRow>,
): boolean => a.status === b.status && readBasis(a) === readBasis(b);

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
 * Whether attaching fetches is the client's to decide, by the age it lets a
 * page have. A refresh always fetches, in place of a refetch already running,
 * and answers with what the client then holds; a first load still running,
 * with nothing cached, is the one fetch it joins.
 *
 * A query whose fetch was forbidden delivers no success, in that request or
 * a later one, until its latest fetch completes: a write into its cache, such
 * as an optimistic update, is no grant of access, nor is an earlier fetch
 * that ends after the one refused, and it answers as forbidden still.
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
   * The queries a fetch was forbidden for, by their canonical key, with what
   * was delivered then: their rows stay withdrawn until the query's latest
   * fetch completes.
   */
  const forbidden = new Map<string, SourceDelivery<TRow>>();
  /** The latest fetch of each query, by the same key, until it completes. */
  const latest = new Map<string, symbol>();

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
          const fetch = Symbol(mark);
          latest.set(mark, fetch);
          const page = await config.fetchPage(request);
          // The latest fetch completed: the reader may see the query again.
          if (latest.get(mark) === fetch) {
            latest.delete(mark);
            forbidden.delete(mark);
          }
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
            forbidden.set(mark, answer);
          }
          return answer;
        }
        // Pending, the coordinator already shows the request as in flight.
        return status === "pending" || data === undefined
          ? null
          : (forbidden.get(mark) ?? { status: "succeeded", page: data });
      },
    };
  };

  return {
    capabilities,
    ...(config.listRefusals === undefined
      ? {}
      : { listRefusals: config.listRefusals }),
    readDelivery(request) {
      if (request.refresh) {
        return null;
      }
      const { observer, readObservation } = observeQuery(request);
      try {
        return readObservation(observer.getCurrentResult());
      } finally {
        observer.destroy();
      }
    },
    execute(request, deliver) {
      const { observer, readObservation } = observeQuery(request);
      /** What a refresh asks to replace; null for any other request. */
      const held = request.refresh
        ? readObservation(observer.getCurrentResult())
        : null;
      /** What the reader was last given, so the same is not said again. */
      let given = held;
      let released = false;

      const push = (observation: QueryObservation<SourcePage<TRow>>): void => {
        const delivery = readObservation(observation);
        if (
          delivery !== null &&
          (given === null || !isSameAnswer(given, delivery))
        ) {
          given = delivery;
          deliver(delivery);
        }
      };

      // Fetched before it is subscribed to, so a stale query, which
      // subscribing would fetch too, is fetched once.
      const refetching = request.refresh ? observer.refetch() : null;
      const unsubscribe = observer.subscribe(push);
      push(observer.getCurrentResult());
      void refetching?.then((observation) => {
        // Read even once released: a refusal is remembered for the next request.
        const delivery = readObservation(observation);
        // The fetch may end with what was held before it: that answers too.
        if (!released && delivery !== null && given === held) {
          given = delivery;
          deliver(delivery);
        }
      });
      return () => {
        released = true;
        unsubscribe();
        observer.destroy();
      };
    },
    ...(config.runAction === undefined ? {} : { runAction: config.runAction }),
  };
}

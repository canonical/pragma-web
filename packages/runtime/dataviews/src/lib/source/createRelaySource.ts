import { type Query, type Slice, spellSliceKey } from "../query/index.js";
import type { SourceDelivery, SourceRefusal } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import copyCapabilities from "./copyCapabilities.js";
import describeError from "./describeError.js";
import readRelayPage from "./readRelayPage.js";
import resolveErrorDelivery from "./resolveErrorDelivery.js";
import type {
  RelayConnection,
  RelaySnapshot,
  RelaySourceConfig,
  Source,
  SourceRequest,
} from "./types.js";

/**
 * Whether normalization selections carry a `@connection` handle, which the
 * Relay compiler writes wherever a query reads through `@connection` — on
 * the query itself or through an unmasked fragment. Relay merges such a
 * connection's pages into one list, so a page's data would be every page
 * read so far. A handle under a plural field belongs to each row's own
 * list, not to the page, so rows are not searched.
 */
const mergesPages = (selections: readonly unknown[]): boolean =>
  selections.some(
    (selection) =>
      typeof selection === "object" &&
      selection !== null &&
      (("handle" in selection && selection.handle === "connection") ||
        (!("plural" in selection && selection.plural === true) &&
          "selections" in selection &&
          Array.isArray(selection.selections) &&
          mergesPages(selection.selections))),
  );

/** How many queries keep their cursors for paging back and forth. */
const REMEMBERED_QUERIES = 32;

/** A failure in words of the source's own, with what caused it, if anything. */
const failWith = (
  reason: string,
  cause: unknown = null,
): SourceDelivery<never> => ({
  status: "failed",
  failure: { reason, cause, transient: null },
});

/** Why a page beyond the trail cannot be reached. */
const describeUnreachable = (page: number): string =>
  `a forward connection reaches page ${page} only from page ${page - 1}`;

/**
 * Create a source over a forward-paginating Relay connection. Each request
 * retains its operation, delivers a page already in the store at once,
 * fetches it, and delivers every later store change to the page — a
 * mutation or a local update — so the collection follows Relay's store
 * rather than keeping a cache of its own. Releasing unsubscribes, cancels
 * the fetch and releases the retention. A page whose fetch was forbidden
 * delivers nothing from the store, in that request or a later one, until a
 * fetch of it completes. A page the store holds whole is also read without a
 * fetch; one it lacks some of, or that was forbidden, reads as nothing held.
 * A refresh answers once its fetch does, not from the store.
 *
 * A forward connection reaches a page only through the one before it: the
 * source remembers each page's end cursor per query and page size, and
 * refuses a page it has neither a token nor a remembered cursor for, as
 * after a reload onto page three. The query pages by its own `first` and
 * `after` arguments: one paging through `@connection` is refused, since
 * Relay merges its pages. A connection with no `totalCount` counts nothing
 * rather than counting zero; a page with a missing record fails rather than
 * delivering a shorter page.
 *
 * @note Impure: remembers each query's cursor trail and the pages a fetch
 * was forbidden for, and each request retains, subscribes to and fetches
 * from the Relay environment.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createRelaySource<
  TQuery extends { readonly response: unknown },
  TRow extends object = RowRecord,
>(config: RelaySourceConfig<TQuery, TRow>): Source<TRow> {
  const capabilities = copyCapabilities(config.capabilities);
  const { environment } = config;
  /** Per query and page size, the cursor each reached page starts after. */
  const trails = new Map<string, Map<number, string>>();

  /**
   * The pages a fetch was forbidden for, keyed as the trails are plus the
   * page. Their rows stay withdrawn, whatever the store still holds, until a
   * fetch of the page completes: a return to the query reads the store at
   * once, and must not show the refused page while the fetch runs.
   */
  const forbidden = new Set<string>();

  /** The trail one query keeps its cursors under: what it asks for, and how
   * many rows at a time. */
  const spellTrailKey = (slice: Slice, size: number): string =>
    `${size}:${spellSliceKey(slice)}`;

  /** The trail of one query, now the most recently used. */
  const touchTrail = (key: string): Map<number, string> => {
    const trail = trails.get(key) ?? new Map<number, string>();
    trails.delete(key);
    trails.set(key, trail);
    for (const oldest of trails.keys()) {
      if (trails.size <= REMEMBERED_QUERIES) {
        break;
      }
      trails.delete(oldest);
    }
    return trail;
  };

  /** The cursor one page starts after, or undefined when none reaches it. */
  const findCursor = (query: Query): string | null | undefined => {
    const { slice, window } = query;
    if (window.cursor !== null) {
      return window.cursor;
    }
    if (window.page === 1) {
      return null;
    }
    return trails.get(spellTrailKey(slice, window.size))?.get(window.page);
  };

  /**
   * Read a request as the operation that answers it, and the reading of what
   * the store holds of it: a delivery, or null while the store lacks some of
   * it or the page is forbidden.
   */
  const readRequest = (request: SourceRequest) => {
    const { slice, window } = request;
    const key = spellTrailKey(slice, window.size);
    /** The forbidden mark this request's page is kept under. */
    const mark = `${window.page}@${key}`;
    const after = findCursor(request);
    if (after === undefined) {
      // The binding refuses this before it gets here; a caller asking the
      // source itself still gets a reason rather than a wrong page.
      throw new Error(describeUnreachable(window.page));
    }
    const operation = config.buildOperation({
      slice,
      first: window.size,
      after,
      facets: request.facets,
    });
    if (mergesPages(operation.request.node.operation.selections)) {
      throw new Error(
        "a query paging through @connection merges its pages; page it by its first and after arguments instead",
      );
    }
    // Only a request that proceeds counts as using its query's cursors.
    const trail = touchTrail(key);
    return {
      mark,
      operation,
      readSnapshot({
        data,
        isMissingData,
      }: RelaySnapshot): SourceDelivery<TRow> | null {
        if (isMissingData || forbidden.has(mark)) {
          return null;
        }
        let connection: RelayConnection<TRow> | null | undefined;
        try {
          // The operation's fragment reads exactly the query's response,
          // as Relay's own hooks type it.
          connection = config.readConnection(data as TQuery["response"]);
        } catch (error) {
          return failWith(describeError(error), error);
        }
        const reading = readRelayPage(connection);
        if (reading.status === "failed") {
          return failWith(reading.reason);
        }
        if (reading.endCursor === null) {
          trail.delete(window.page + 1);
        } else {
          trail.set(window.page + 1, reading.endCursor);
        }
        return { status: "succeeded", page: reading.page };
      },
    };
  };

  return {
    capabilities,
    listRefusals(query: Query): readonly SourceRefusal[] {
      if (findCursor(query) !== undefined) {
        return [];
      }
      return [
        {
          part: "window",
          code: "unreachable-page",
          field: null,
          operator: null,
          reason: describeUnreachable(query.window.page),
        },
      ];
    },
    readDelivery(request) {
      if (request.refresh) {
        return null;
      }
      const { operation, readSnapshot } = readRequest(request);
      return readSnapshot(environment.lookup(operation.fragment));
    },
    execute(request, deliver) {
      const { mark, operation, readSnapshot } = readRequest(request);
      /** How to release what this request has acquired, newest first. */
      const acquired: (() => void)[] = [];
      const release = (): void => {
        for (const dispose of acquired.splice(0).reverse()) {
          dispose();
        }
      };
      let latest: RelaySnapshot = { data: undefined, isMissingData: true };
      /** Whether the fetch has finished, successfully or not. */
      let settled = false;
      /** What was delivered last: the data read, or a failure's reason. */
      let delivered: unknown;
      /** Whether the request still waits for its first delivery. */
      let waiting = true;

      /** Deliver once per thing read: the same data or reason is not repeated. */
      const send = (what: unknown, delivery: SourceDelivery<TRow>): void => {
        if (what !== delivered) {
          delivered = what;
          waiting = false;
          deliver(delivery);
        }
      };

      const publish = (): void => {
        const { data, isMissingData } = latest;
        if (!isMissingData && data === delivered) {
          return;
        }
        const delivery = readSnapshot(latest);
        if (delivery !== null) {
          send(data, delivery);
        } else if (settled && isMissingData && !forbidden.has(mark)) {
          // While the fetch runs, missing data is data still to come.
          send(
            "missing",
            failWith("the store is missing data this page selects"),
          );
        }
      };

      try {
        const retention = environment.retain(operation);
        acquired.push(() => retention.dispose());
        latest = environment.lookup(operation.fragment);
        const store = environment.subscribe(latest, (snapshot) => {
          latest = snapshot;
          publish();
        });
        acquired.push(() => store.dispose());
        if (request.refresh) {
          // What the store holds is what the refresh asks to replace.
          delivered = latest.data;
        } else {
          publish();
        }
        const fetch = environment.execute({ operation }).subscribe({
          error(error) {
            settled = true;
            const answer = resolveErrorDelivery(error, config.isForbidden);
            if (answer.status === "forbidden") {
              forbidden.add(mark);
            }
            send(error, answer);
          },
          complete() {
            settled = true;
            // A fetch of the page completed: the reader may see it again.
            forbidden.delete(mark);
            if (waiting) {
              // Fetched again and unchanged, what was held is the answer.
              delivered = undefined;
            }
            publish();
          },
        });
        acquired.push(() => fetch.unsubscribe());
      } catch (error) {
        // A request that cannot start holds nothing.
        release();
        throw error;
      }
      return release;
    },
    ...(config.runAction === undefined ? {} : { runAction: config.runAction }),
  };
}

/**
 * Every source answers the provider in one way, whoever keeps the rows: what
 * it holds is read within the call and starts nothing, a request answers
 * with the same and says nothing once released, a source that holds nothing
 * is asked for nothing until its provider is observed, and a refresh loads
 * again over the rows shown.
 */

import { QueryClient, QueryObserver } from "@tanstack/query-core";
import {
  createOperationDescriptor,
  Environment,
  type GraphQLResponse,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { RELAY_MACHINES_QUERY } from "../../../testing/fixtures.js";
import {
  buildPage,
  createDeferred,
  createManualSource,
  type Deferred,
  observeUntilFinished,
  type RelayMachinesOperation,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import { DEFAULT_WINDOW, EMPTY_SLICE } from "../../lib/query/index.js";
import type { SourceDelivery } from "../../lib/result/index.js";
import type { RowRecord } from "../../lib/rows/index.js";
import {
  createArraySource,
  createLoadedSource,
  createQuerySource,
  createRelaySource,
  declareCapabilities,
  type Source,
  type SourceRequest,
} from "../../lib/source/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "id", kind: "text" }],
});

const capabilities = declareCapabilities(machines, {});

/** The query a provider starts on. */
const QUERY = { slice: EMPTY_SLICE, window: DEFAULT_WINDOW };

const REQUEST: SourceRequest = {
  requestId: "r1",
  ...QUERY,
  facets: [],
  refresh: false,
};

/** The one page behind every source. */
const PAGE = buildPage([{ id: "m1" }, { id: "m2" }]);

/** A source holding nothing yet, and what its loads come to. */
type Subject = {
  readonly source: Source;
  /** Deliver the page, to whoever asked and into what the source holds. */
  readonly answer: () => Promise<void>;
  /** Load the page as somebody beside the provider does. */
  readonly loadElsewhere: () => void;
  /** End every load still running with an error. */
  readonly fail: (error: Error) => void;
  /** How often it went to where the rows are. */
  readonly countRequests: () => number;
};

/** Loads that end when the test says, in the order they were asked for. */
const createLoads = <TAnswer>() => {
  const loads: Deferred<TAnswer>[] = [];
  return {
    load: (): Promise<TAnswer> => {
      const load = createDeferred<TAnswer>();
      loads.push(load);
      return load.promise;
    },
    resolve(answer: TAnswer): void {
      for (const load of loads) {
        load.resolve(answer);
      }
    },
    fail(error: Error): void {
      for (const load of loads) {
        load.reject(error);
      }
    },
    count: () => loads.length,
  };
};

const buildQuerySubject = (): Subject => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  const loads = createLoads<typeof PAGE>();
  const source = createQuerySource({
    capabilities,
    queryKey: ["machines"],
    fetchPage: loads.load,
    createObserver: (options) => new QueryObserver(client, options),
  });
  return {
    source,
    async answer() {
      if (loads.count() === 0) {
        // Somebody else's use of the client, as a prefetch is.
        source.execute(REQUEST, () => {})();
      }
      loads.resolve(PAGE);
      await vi.waitFor(() => expect(client.isFetching()).toBe(0));
    },
    loadElsewhere: () => void client.refetchQueries(),
    fail: loads.fail,
    countRequests: loads.count,
  };
};

const RELAY_ANSWER: GraphQLResponse = {
  data: {
    machines: {
      totalCount: PAGE.rows.length,
      pageInfo: { endCursor: null, hasNextPage: false },
      edges: PAGE.rows.map(({ id }) => ({
        node: { id, name: id, status: "ready" },
      })),
    },
  },
};

const buildRelaySubject = (): Subject => {
  const loads = createLoads<GraphQLResponse>();
  const environment = new Environment({
    network: Network.create(() => Observable.from(loads.load())),
    store: new Store(new RecordSource()),
  });
  const operation = createOperationDescriptor(RELAY_MACHINES_QUERY, {
    first: DEFAULT_WINDOW.size,
    after: null,
    status: null,
  });
  return {
    source: createRelaySource<RelayMachinesOperation>({
      capabilities: declareCapabilities(machines, {
        pagination: { kind: "cursor", backward: false, durable: false },
      }),
      environment,
      buildOperation: () => operation,
      readConnection: (data) => data.machines,
    }),
    async answer() {
      if (loads.count() === 0) {
        // Somebody else's use of the store, as a preloaded query is.
        environment.retain(operation);
        environment.commitPayload(operation, RELAY_ANSWER.data);
      }
      loads.resolve(RELAY_ANSWER);
    },
    loadElsewhere: () => {
      environment.execute({ operation }).subscribe({});
    },
    fail: loads.fail,
    countRequests: loads.count,
  };
};

const buildLoadedSubject = (): Subject => {
  const loads = createLoads<void>();
  const source = createLoadedSource<RowRecord>({
    capabilities,
    loaded: {
      query: { ...QUERY, window: { ...DEFAULT_WINDOW, page: 2 } },
      page: buildPage([]),
    },
    reload: loads.load,
  });
  return {
    source,
    async answer() {
      source.accept({ query: QUERY, page: PAGE });
      loads.resolve();
    },
    loadElsewhere: () => void loads.load(),
    fail: loads.fail,
    countRequests: loads.count,
  };
};

const buildManualSubject = (): Subject => {
  let held: SourceDelivery | null = null;
  const manual = createManualSource();
  const deliver = (delivery: SourceDelivery): void => {
    for (const call of manual.calls) {
      if (call.releases === 0) {
        call.deliver(delivery);
      }
    }
  };
  return {
    source: {
      ...manual.source,
      readDelivery: ({ refresh }) => (refresh ? null : held),
    },
    async answer() {
      held = { status: "succeeded", page: PAGE };
      deliver(held);
    },
    loadElsewhere: () => {
      manual.source.execute(REQUEST, () => {});
    },
    fail: ({ message }) =>
      deliver({
        status: "failed",
        failure: { reason: message, cause: null, transient: null },
      }),
    countRequests: () => manual.calls.length,
  };
};

/**
 * The sources that load their rows, each with how often observing one that
 * holds nothing goes for them: the application loads for the loaded source.
 */
const LOADING = [
  ["the query-client source", buildQuerySubject, 1],
  ["the Relay source", buildRelaySubject, 1],
  ["the loaded source", buildLoadedSubject, 0],
  ["a source written by hand", buildManualSubject, 1],
] as const;

const buildArraySource = () =>
  createArraySource({ rows: PAGE.rows, collection: machines });

const HOLDING = [
  ["the array source", async () => buildArraySource()],
  ...LOADING.slice(0, 3).map(
    ([name, createSubject]) =>
      [
        name,
        async () => {
          const { source, answer } = createSubject();
          await answer();
          return source;
        },
      ] as const,
  ),
] as const;

const build = (source: Source) => {
  const provider = createDataViewsProvider({ collection: machines, source });
  const readShown = () => {
    const { outcome, rows } = provider.store.result.state.get();
    return [outcome.status, ...rows.ids];
  };
  return { provider, readShown };
};

describe("every source keeps one contract", () => {
  describe.each(HOLDING)("%s, holding the page", (_name, createSource) => {
    it("reads what it holds within the call, the same each time", async () => {
      const source = await createSource();
      const delivery = source.readDelivery(REQUEST);
      expect(delivery).toMatchObject({
        status: "succeeded",
        page: { rows: [{ id: "m1" }, { id: "m2" }] },
      });
      expect(source.readDelivery(REQUEST)).toEqual(delivery);
    });

    it("answers a request at once with what it reads", async () => {
      const source = await createSource();
      const deliver = vi.fn();
      const release = source.execute(REQUEST, deliver);
      expect(deliver.mock.calls.at(0)).toEqual([source.readDelivery(REQUEST)]);
      release();
    });

    it("is drawn as the provider is built, and stands once observed", async () => {
      const { provider, readShown } = build(await createSource());
      expect(readShown()).toEqual(["ready", "m1", "m2"]);
      // Relay reads its store into new objects, so its rows may be published
      // again: the same ones, never through another status.
      const shown = new Set<string>();
      provider.store.result.state.subscribe(() => {
        shown.add(readShown().join(" "));
      });
      observeUntilFinished(provider);
      expect(readShown()).toEqual(["ready", "m1", "m2"]);
      shown.delete("ready m1 m2");
      expect([...shown]).toEqual([]);
    });
  });

  describe.each(LOADING)(
    "%s, holding nothing",
    (_name, createSubject, requests) => {
      it("reads null, and starts nothing", () => {
        const { source, countRequests } = createSubject();
        expect(source.readDelivery(REQUEST)).toBeNull();
        expect(countRequests()).toBe(0);
      });

      it("is asked for nothing until the provider is observed, then answers", async () => {
        const { source, answer, countRequests } = createSubject();
        const { provider, readShown } = build(source);
        expect(readShown()).toEqual(["idle"]);
        expect(countRequests()).toBe(0);
        observeUntilFinished(provider);
        expect(readShown()).toEqual(["pending"]);
        await answer();
        await vi.waitFor(() => {
          expect(readShown()).toEqual(["ready", "m1", "m2"]);
        });
        expect(countRequests()).toBe(requests);
      });

      it("says nothing to a request released before its answer", async () => {
        const { source, answer } = createSubject();
        const deliver = vi.fn();
        source.execute(REQUEST, deliver)();
        await answer();
        expect(deliver).not.toHaveBeenCalled();
      });
    },
  );

  describe.each(LOADING)("%s, refreshed", (_name, createSubject) => {
    /** A provider observed over its page, with the loads made since. */
    const show = async () => {
      const { source, countRequests, ...subject } = createSubject();
      const { answer } = subject;
      await answer();
      const { provider, readShown } = build(source);
      observeUntilFinished(provider);
      await answer();
      const before = countRequests();
      return {
        ...subject,
        provider,
        readShown,
        countLoads: () => countRequests() - before,
      };
    };

    it("loads again once over the rows, and ends with the answer", async () => {
      const { answer, countLoads, provider, readShown } = await show();
      provider.refresh();
      expect(readShown()).toEqual(["refreshing", "m1", "m2"]);
      expect(countLoads()).toBe(1);
      await answer();
      await vi.waitFor(() => {
        expect(readShown()).toEqual(["ready", "m1", "m2"]);
      });
      expect(countLoads()).toBe(1);
    });

    it("loads again though the page is being loaded already", async () => {
      const { answer, countLoads, loadElsewhere, provider, readShown } =
        await show();
      loadElsewhere();
      expect(countLoads()).toBe(1);
      provider.refresh();
      expect(countLoads()).toBe(2);
      await answer();
      await vi.waitFor(() => {
        expect(readShown()).toEqual(["ready", "m1", "m2"]);
      });
    });

    it("keeps the rows where loading again fails", async () => {
      const { fail, provider, readShown } = await show();
      provider.refresh();
      fail(new Error("offline"));
      await vi.waitFor(() => {
        expect(readShown()).toEqual(["refresh-failed", "m1", "m2"]);
      });
    });

    it("answers no refresh from what it holds within the call", async () => {
      const { source, answer } = createSubject();
      await answer();
      expect(source.readDelivery({ ...REQUEST, refresh: true })).toBeNull();
    });
  });

  it("the array source, refreshed, answers at once: it holds every row", () => {
    const { provider, readShown } = build(buildArraySource());
    observeUntilFinished(provider);
    provider.refresh();
    expect(readShown()).toEqual(["ready", "m1", "m2"]);
  });
});

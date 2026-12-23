/**
 * Every source answers the provider in one way, whoever keeps the rows: what
 * it holds is read within the call and starts nothing, a request answers
 * with the same and says nothing once released, and a source that holds
 * nothing is asked for nothing until its provider is observed.
 */

import { QueryClient, QueryObserver } from "@tanstack/query-core";
import {
  type ConcreteRequest,
  createOperationDescriptor,
  Environment,
  type GraphQLResponse,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import {
  buildPage,
  createDeferred,
  createManualSource,
  observeUntilFinished,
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

/** A source holding nothing yet, and the arrival of the page it stands for. */
type Subject = {
  readonly source: Source;
  /** Deliver the page, to whoever asked and into what the source holds. */
  readonly answer: () => Promise<void>;
  /** How often it went to where the rows are. */
  readonly countRequests: () => number;
};

const buildQuerySubject = (): Subject => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Number.POSITIVE_INFINITY } },
  });
  const arriving = createDeferred<typeof PAGE>();
  const fetchPage = vi.fn(() => arriving.promise);
  const source = createQuerySource({
    capabilities,
    queryKey: ["machines"],
    fetchPage,
    createObserver: (options) => new QueryObserver(client, options),
  });
  return {
    source,
    async answer() {
      if (fetchPage.mock.calls.length === 0) {
        // Somebody else's use of the client, as a prefetch is.
        source.execute(REQUEST, () => {})();
      }
      arriving.resolve(PAGE);
      await vi.waitFor(() => expect(client.isFetching()).toBe(0));
    },
    countRequests: () => fetchPage.mock.calls.length,
  };
};

const buildScalar = (name: string) => ({
  alias: null,
  args: null,
  kind: "ScalarField",
  name,
  storageKey: null,
});

const buildLinked = (
  name: string,
  concreteType: string,
  plural: boolean,
  selections: readonly unknown[],
) => ({
  alias: null,
  args: null,
  concreteType,
  kind: "LinkedField",
  name,
  plural,
  selections,
  storageKey: null,
});

const selections = [
  buildLinked("machines", "MachineConnection", false, [
    buildLinked("pageInfo", "PageInfo", false, [
      buildScalar("endCursor"),
      buildScalar("hasNextPage"),
    ]),
    buildLinked("edges", "MachineEdge", true, [
      buildLinked("node", "Machine", false, [buildScalar("id")]),
    ]),
  ]),
];

/** What the Relay compiler emits for the one page of machines. */
const MachinesQuery = {
  kind: "Request",
  fragment: {
    abstractKey: null,
    argumentDefinitions: [],
    kind: "Fragment",
    metadata: null,
    name: "MachinesQuery",
    selections,
    type: "Query",
  },
  operation: {
    argumentDefinitions: [],
    kind: "Operation",
    name: "MachinesQuery",
    selections,
  },
  params: {
    cacheID: "MachinesQuery",
    id: null,
    metadata: {},
    name: "MachinesQuery",
    operationKind: "query",
    text: "query MachinesQuery",
  },
} as unknown as ConcreteRequest;

const RELAY_ANSWER: GraphQLResponse = {
  data: {
    machines: {
      pageInfo: { endCursor: null, hasNextPage: false },
      edges: PAGE.rows.map((node) => ({ node })),
    },
  },
};

type MachinesOperation = {
  readonly response: {
    readonly machines: {
      readonly pageInfo: {
        readonly endCursor: string | null;
        readonly hasNextPage: boolean;
      };
      readonly edges: readonly { readonly node: { readonly id: string } }[];
    } | null;
  };
};

const buildRelaySubject = (): Subject => {
  let requests = 0;
  const arriving = createDeferred<GraphQLResponse>();
  const environment = new Environment({
    network: Network.create(() => {
      requests += 1;
      return Observable.from(arriving.promise);
    }),
    store: new Store(new RecordSource()),
  });
  const operation = createOperationDescriptor(MachinesQuery, {});
  return {
    source: createRelaySource<MachinesOperation>({
      capabilities: declareCapabilities(machines, {
        pagination: { kind: "cursor", backward: false, durable: false },
      }),
      environment,
      buildOperation: () => operation,
      readConnection: (data) => data.machines,
    }),
    async answer() {
      environment.retain(operation);
      environment.commitPayload(operation, RELAY_ANSWER.data);
      arriving.resolve(RELAY_ANSWER);
      await arriving.promise;
    },
    countRequests: () => requests,
  };
};

const buildLoadedSubject = (): Subject => {
  const reload = vi.fn(() => Promise.resolve());
  const source = createLoadedSource<RowRecord>({
    capabilities,
    loaded: {
      query: { ...QUERY, window: { ...DEFAULT_WINDOW, page: 2 } },
      page: buildPage([]),
    },
    reload,
  });
  return {
    source,
    answer: async () => source.accept({ query: QUERY, page: PAGE }),
    countRequests: () => reload.mock.calls.length,
  };
};

const buildManualSubject = (): Subject => {
  let held: SourceDelivery | null = null;
  const manual = createManualSource();
  return {
    source: { ...manual.source, readDelivery: () => held },
    async answer() {
      held = { status: "succeeded", page: PAGE };
      for (const call of manual.calls) {
        if (call.releases === 0) {
          call.deliver(held);
        }
      }
    },
    countRequests: () => manual.calls.length,
  };
};

/** The sources that wait for their rows; the array source always holds them. */
const WAITING = [
  ["the query-client source", buildQuerySubject],
  ["the Relay source", buildRelaySubject],
  ["the loaded source", buildLoadedSubject],
  ["a source written by hand", buildManualSubject],
] as const;

const buildArraySource = () =>
  createArraySource({ rows: PAGE.rows, collection: machines });

const HOLDING = [
  ["the array source", async () => buildArraySource()],
  ...WAITING.slice(0, 3).map(
    ([name, build]) =>
      [
        name,
        async () => {
          const { source, answer } = build();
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

  describe.each(WAITING)("%s, holding nothing", (_name, createSubject) => {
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
    });

    it("says nothing to a request released before its answer", async () => {
      const { source, answer } = createSubject();
      const deliver = vi.fn();
      source.execute(REQUEST, deliver)();
      await answer();
      expect(deliver).not.toHaveBeenCalled();
    });
  });
});

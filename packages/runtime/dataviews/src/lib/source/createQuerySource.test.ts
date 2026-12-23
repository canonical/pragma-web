import {
  QueryClient,
  QueryObserver as TanStackObserver,
} from "@tanstack/query-core";
import { describe, expect, it, vi } from "vitest";
import {
  createDeferred,
  type Deferred,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../provider/index.js";
import { DEFAULT_WINDOW, type Slice } from "../query/index.js";
import type { SourceDelivery, SourcePage } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import createQuerySource from "./createQuerySource.js";
import type {
  QueryObservation,
  QueryObserver,
  Source,
  SourceActionRunner,
  SourceCapabilities,
  SourceRequest,
} from "./types.js";

/**
 * The query-client source, exercised against the real `@tanstack/query-core`
 * client: its cache, its refetching and its external writes. The source
 * itself imports nothing from the library — the client reaches it through
 * the structural observer surface, which these tests prove the real
 * `QueryObserver` satisfies.
 */

const emptySlice: Slice = { filter: [], search: null, sort: [], group: [] };

const buildRequest = (
  overrides: Partial<SourceRequest> = {},
): SourceRequest => ({
  requestId: "i1:r1",
  slice: emptySlice,
  window: DEFAULT_WINDOW,
  facets: [],
  refresh: false,
  ...overrides,
});

/** A constrained REST endpoint: one sort term, exact matched counts. */
const endpoint: SourceCapabilities = declare({
  filter: { status: ["isAny"] },
  search: { fields: ["name"] },
  sort: declareSort(["cpu"], 1),
  counts: { pageable: "exact", matched: "exact" },
});

const buildExact = (value: number) => ({ kind: "exact" as const, value });

const buildSourcePage = (
  rows: readonly RowRecord[],
  matched: number,
): SourcePage => ({
  rows,
  groups: null,
  facets: {},
  counts: {
    pageable: buildExact(matched),
    matched: buildExact(matched),
  },
  more: null,
  cursors: null,
});

const createDeliverySpy = () => vi.fn<(delivered: SourceDelivery) => void>();

const readDelivery = (
  deliver: ReturnType<typeof createDeliverySpy>,
  index: number,
): SourceDelivery => {
  const call = deliver.mock.calls.at(index);
  if (call === undefined) {
    throw new Error(`expected a delivery at index ${index}`);
  }
  const [delivered] = call;
  return delivered;
};

const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });

const createSource = (
  queryClient: QueryClient,
  fetchPage: (request: SourceRequest) => Promise<SourcePage>,
  queryKey: readonly unknown[] = ["machines"],
  isForbidden?: (error: unknown) => boolean,
) =>
  createQuerySource({
    capabilities: endpoint,
    queryKey,
    fetchPage,
    createObserver: (query) => new TanStackObserver(queryClient, query),
    ...(isForbidden === undefined ? {} : { isForbidden }),
  });

/** The single cached query key, or a failure rather than an empty key. */
const readSoleQueryKey = (queryClient: QueryClient): readonly unknown[] => {
  const entries = queryClient.getQueryCache().getAll();
  const [entry] = entries;
  if (entries.length !== 1 || entry === undefined) {
    throw new Error(`expected exactly one cached query, got ${entries.length}`);
  }
  return entry.queryKey;
};

describe("createQuerySource", () => {
  describe("createQuerySource over @tanstack/query-core", () => {
    it("delivers the fetched page and its counts", async () => {
      const deliver = createDeliverySpy();
      const fetchPage = vi
        .fn()
        .mockResolvedValue(buildSourcePage([{ id: "a" }], 42));
      createSource(createClient(), fetchPage).execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalled());
      expect(readDelivery(deliver, 0)).toEqual({
        status: "succeeded",
        page: buildSourcePage([{ id: "a" }], 42),
      });
    });

    it("delivers a rejected fetch as a failure carrying its message", async () => {
      const deliver = createDeliverySpy();
      const error = new Error("503 from ex:api");
      const fetchPage = vi.fn().mockRejectedValue(error);
      createSource(createClient(), fetchPage).execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalled());
      expect(readDelivery(deliver, 0)).toEqual({
        status: "failed",
        failure: { reason: "503 from ex:api", cause: error, transient: null },
      });
    });

    it("freezes the declaration it was handed", () => {
      const fields = ["cpu"];
      const built = createQuerySource({
        capabilities: declare({ sort: declareSort(fields, 1) }),
        queryKey: ["machines"],
        fetchPage: () => Promise.resolve(buildSourcePage([], 0)),
        createObserver: (query) => new TanStackObserver(createClient(), query),
      });
      expect(Object.isFrozen(built.capabilities)).toBe(true);
      fields.push("zone");
      expect(built.capabilities.sort.fields).toEqual(["cpu"]);
    });

    it("keys the cache by the canonical query, so respellings share it", async () => {
      const queryClient = createClient();
      const fetchPage = vi
        .fn()
        .mockResolvedValue(buildSourcePage([{ id: "a" }], 1));
      const built = createSource(queryClient, fetchPage);
      const spelled: Slice = {
        ...emptySlice,
        filter: [
          { field: "status", operator: "isAny", operands: ["ready", "failed"] },
        ],
      };
      const respelled: Slice = {
        ...emptySlice,
        filter: [
          { field: "status", operator: "isAny", operands: ["failed", "ready"] },
        ],
      };

      const first = createDeliverySpy();
      built.execute(buildRequest({ slice: spelled }), first);
      await vi.waitFor(() => expect(first).toHaveBeenCalled());

      const second = createDeliverySpy();
      built.execute(
        buildRequest({ requestId: "i1:r2", slice: respelled }),
        second,
      );
      expect(second).toHaveBeenCalledTimes(1);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      expect(queryClient.getQueryCache().getAll()).toHaveLength(1);
    });

    it("fetches a different query separately", async () => {
      const queryClient = createClient();
      const fetchPage = vi.fn().mockResolvedValue(buildSourcePage([], 0));
      const built = createSource(queryClient, fetchPage);
      built.execute(buildRequest(), createDeliverySpy());
      built.execute(
        buildRequest({
          requestId: "i1:r2",
          slice: { ...emptySlice, search: "web" },
        }),
        createDeliverySpy(),
      );
      await vi.waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
      expect(queryClient.getQueryCache().getAll()).toHaveLength(2);
    });

    it("fetches a different window separately", async () => {
      const queryClient = createClient();
      const fetchPage = vi.fn().mockResolvedValue(buildSourcePage([], 0));
      const built = createSource(queryClient, fetchPage);
      built.execute(buildRequest(), createDeliverySpy());
      built.execute(
        buildRequest({
          requestId: "i1:r2",
          window: { ...DEFAULT_WINDOW, page: 2 },
        }),
        createDeliverySpy(),
      );
      await vi.waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
      expect(queryClient.getQueryCache().getAll()).toHaveLength(2);
    });

    it("namespaces two endpoints sharing one client by their key prefix", async () => {
      const queryClient = createClient();
      const machines = vi
        .fn()
        .mockResolvedValue(buildSourcePage([{ id: "m" }], 1));
      const images = vi
        .fn()
        .mockResolvedValue(buildSourcePage([{ id: "i" }], 1));
      createSource(queryClient, machines, ["machines"]).execute(
        buildRequest(),
        createDeliverySpy(),
      );
      createSource(queryClient, images, ["images"]).execute(
        buildRequest(),
        createDeliverySpy(),
      );
      await vi.waitFor(() => expect(images).toHaveBeenCalledTimes(1));
      expect(machines).toHaveBeenCalledTimes(1);
      expect(queryClient.getQueryCache().getAll()).toHaveLength(2);
    });

    it("delivers a cached page at attach time without refetching", async () => {
      const queryClient = createClient();
      const fetchPage = vi
        .fn()
        .mockResolvedValue(buildSourcePage([{ id: "a" }], 1));
      const built = createSource(queryClient, fetchPage);
      const warm = createDeliverySpy();
      const release = built.execute(buildRequest(), warm);
      await vi.waitFor(() => expect(warm).toHaveBeenCalled());
      release();

      const deliver = createDeliverySpy();
      built.execute(buildRequest({ requestId: "i1:r2" }), deliver);
      expect(deliver).toHaveBeenCalledTimes(1);
      expect(readDelivery(deliver, 0)).toEqual({
        status: "succeeded",
        page: buildSourcePage([{ id: "a" }], 1),
      });
      expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    it("delivers a write into the client's cache as an external change", async () => {
      const queryClient = createClient();
      const built = createSource(queryClient, () =>
        Promise.resolve(buildSourcePage([{ id: "a" }], 1)),
      );
      const deliver = createDeliverySpy();
      built.execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));

      queryClient.setQueryData(
        readSoleQueryKey(queryClient),
        buildSourcePage([{ id: "z" }], 2),
      );
      expect(deliver).toHaveBeenCalledTimes(2);
      expect(readDelivery(deliver, 1)).toEqual({
        status: "succeeded",
        page: buildSourcePage([{ id: "z" }], 2),
      });
    });

    it("delivers nothing the application writes into a forbidden query's cache", async () => {
      const queryClient = createClient();
      const denied = new Error("403");
      const built = createSource(
        queryClient,
        () => Promise.reject(denied),
        ["machines"],
        (error) => error === denied,
      );
      const deliver = createDeliverySpy();
      built.execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
      expect(readDelivery(deliver, 0)).toEqual({
        status: "forbidden",
        cause: denied,
      });

      // An optimistic update to the list is no grant of access.
      queryClient.setQueryData(
        readSoleQueryKey(queryClient),
        buildSourcePage([{ id: "z" }], 2),
      );
      expect(deliver).toHaveBeenCalledTimes(1);
      // Nor is it to a later request of the same query.
      const later = createDeliverySpy();
      built.execute(buildRequest({ requestId: "i1:r2" }), later);
      expect(later.mock.calls).toEqual([
        [{ status: "forbidden", cause: denied }],
      ]);
    });

    it("delivers a forbidden query again once a fetch of it completes", async () => {
      const queryClient = createClient();
      const denied = new Error("403");
      const fetchPage = vi
        .fn<(request: SourceRequest) => Promise<SourcePage>>()
        .mockRejectedValueOnce(denied)
        .mockResolvedValue(buildSourcePage([{ id: "a" }], 1));
      const built = createSource(
        queryClient,
        fetchPage,
        ["machines"],
        (error) => error === denied,
      );
      const deliver = createDeliverySpy();
      built.execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
      await queryClient.refetchQueries();
      expect(readDelivery(deliver, 1)).toEqual({
        status: "succeeded",
        page: buildSourcePage([{ id: "a" }], 1),
      });
    });

    it("releasing detaches this request's observer and leaves the cache", async () => {
      const queryClient = createClient();
      const built = createSource(queryClient, () =>
        Promise.resolve(buildSourcePage([{ id: "a" }], 1)),
      );
      const deliver = createDeliverySpy();
      const release = built.execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));

      release();
      const key = readSoleQueryKey(queryClient);
      queryClient.setQueryData(key, buildSourcePage([{ id: "z" }], 2));
      expect(deliver).toHaveBeenCalledTimes(1);
      expect(queryClient.getQueryData(key)).toEqual(
        buildSourcePage([{ id: "z" }], 2),
      );
    });

    it("carries an invalidation's refetched page through to the collection", async () => {
      const queryClient = createClient();
      let served = buildSourcePage([{ id: "a" }], 1);
      const provider = createDataViewsProvider({
        collection: createCollection({
          fields: [
            { field: "status", kind: "choices", options: ["ready", "failed"] },
          ],
          identify: readId,
        }),
        source: createSource(queryClient, () => Promise.resolve(served)),
      });
      // The first observer issues the first request; nothing ran before.
      expect(provider.store.result.state.get().pendingRequestId).toBeNull();
      const release = provider.observe();
      const first = provider.store.result.state.get().pendingRequestId;
      expect(first).not.toBeNull();
      await vi.waitFor(() =>
        expect(provider.store.result.state.get().outcome.status).toBe("ready"),
      );
      expect(
        provider.store.result.state.get().outcome.provenance?.requestId,
      ).toBe(first);

      served = buildSourcePage([{ id: "a" }, { id: "b" }], 2);
      await queryClient.invalidateQueries();
      await vi.waitFor(() =>
        expect(
          provider.store.result.state.get().outcome.counts?.matched,
        ).toEqual(buildExact(2)),
      );
      const state = readProviderHost(provider).state.get();
      expect(state.result.provenance).not.toBeNull();
      expect(state.result.provenance?.requestId).not.toBe(first);
      expect(state.resultMatchesQuery).toBe(true);
      release();
    });

    it("carries the refusals the declaration cannot express", () => {
      const listRefusals = vi.fn().mockReturnValue([]);
      const built = createQuerySource({
        capabilities: endpoint,
        queryKey: ["machines"],
        fetchPage: () => Promise.resolve(buildSourcePage([], 0)),
        createObserver: (query) => new TanStackObserver(createClient(), query),
        listRefusals,
      });
      expect(built.listRefusals?.(buildRequest())).toEqual([]);
      expect(listRefusals).toHaveBeenCalledTimes(1);
    });

    it("carries the application's row operations", async () => {
      const runAction = vi.fn<SourceActionRunner>().mockResolvedValue([]);
      const built = createQuerySource({
        capabilities: endpoint,
        queryKey: ["machines"],
        fetchPage: () => Promise.resolve(buildSourcePage([], 0)),
        createObserver: (query) => new TanStackObserver(createClient(), query),
        runAction,
      });
      await built.runAction?.({
        action: "stop",
        targets: { kind: "explicit", ids: ["a"] },
        payload: 1,
      });
      expect(runAction).toHaveBeenCalledWith({
        action: "stop",
        targets: { kind: "explicit", ids: ["a"] },
        payload: 1,
      });
    });

    it("has no optional port unless the application supplies one", () => {
      const built = createSource(createClient(), () =>
        Promise.resolve(buildSourcePage([], 0)),
      );
      expect("refuses" in built).toBe(false);
      expect("runAction" in built).toBe(false);
    });
  });

  describe("createQuerySource readDelivery", () => {
    /** What a new source over the client reads, whoever fetched it. */
    const readHeld = (
      queryClient: QueryClient,
      isForbidden?: (error: unknown) => boolean,
    ) => {
      const fetchPage = vi.fn<(request: SourceRequest) => Promise<SourcePage>>(
        () => Promise.resolve(buildSourcePage([{ id: "a" }], 1)),
      );
      const built = createSource(
        queryClient,
        fetchPage,
        ["machines"],
        isForbidden,
      );
      return { built, fetchPage, held: built.readDelivery(buildRequest()) };
    };

    /** Run one request until it delivers, then release it. */
    const settle = async (built: Source) => {
      const deliver = createDeliverySpy();
      const release = built.execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
      release();
    };

    it("answers null while the cache is empty, and fetches nothing", async () => {
      const queryClient = createClient();
      const { fetchPage, held } = readHeld(queryClient);
      expect(held).toBeNull();
      await Promise.resolve();
      expect(fetchPage).not.toHaveBeenCalled();
      expect(queryClient.isFetching()).toBe(0);
    });

    it("answers the page the cache holds, and leaves no observer on it", async () => {
      const queryClient = createClient();
      await settle(readHeld(queryClient).built);
      const { fetchPage, held } = readHeld(queryClient);
      expect(held).toEqual({
        status: "succeeded",
        page: buildSourcePage([{ id: "a" }], 1),
      });
      expect(fetchPage).not.toHaveBeenCalled();
      expect(
        queryClient.getQueryCache().getAll().at(0)?.getObserversCount(),
      ).toBe(0);
    });

    it("answers the error the cache holds", async () => {
      const queryClient = createClient();
      const error = new Error("503");
      await settle(createSource(queryClient, () => Promise.reject(error)));
      expect(readHeld(queryClient).held).toMatchObject({
        status: "failed",
        failure: { reason: "503", cause: error },
      });
      expect(readHeld(queryClient, () => true).held).toEqual({
        status: "forbidden",
        cause: error,
      });
    });

    it("answers forbidden for a query the source was forbidden, whatever is written into its cache", () => {
      const queryClient = createClient();
      const denied = new Error("403");
      const { built } = readHeld(queryClient, (error) => error === denied);
      queryClient
        .getQueryCache()
        .getAll()
        .at(0)
        ?.setState({ status: "error", error: denied });
      expect(built.readDelivery(buildRequest())).toEqual({
        status: "forbidden",
        cause: denied,
      });
      queryClient.setQueryData(
        readSoleQueryKey(queryClient),
        buildSourcePage([{ id: "z" }], 2),
      );
      expect(built.readDelivery(buildRequest())).toEqual({
        status: "forbidden",
        cause: denied,
      });
    });
  });

  describe("createQuerySource refresh", () => {
    /** A source over fetches the test ends, and the client beneath it. */
    const createRefreshed = (staleTime: number) => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime } },
      });
      const denied = new Error("403");
      const fetches: Deferred<SourcePage>[] = [];
      const built = createSource(
        queryClient,
        () => {
          const fetch = createDeferred<SourcePage>();
          fetches.push(fetch);
          return fetch.promise;
        },
        ["machines"],
        (error) => error === denied,
      );
      /** Execute a request, and hold it to what it delivers. */
      const execute = (refresh: boolean) => {
        const deliver = createDeliverySpy();
        return {
          deliver,
          release: built.execute(buildRequest({ refresh }), deliver),
        };
      };
      const endFetch = (page: SourcePage): void => {
        fetches.at(-1)?.resolve(page);
      };
      return { denied, endFetch, execute, fetches, queryClient };
    };
    const held = buildSourcePage([{ id: "a" }], 1);

    it("fetches a stale page once, not once attached and once more", async () => {
      const { endFetch, execute, fetches } = createRefreshed(0);
      const first = execute(false);
      endFetch(held);
      await vi.waitFor(() => expect(first.deliver).toHaveBeenCalled());
      first.release();
      const { deliver } = execute(true);
      expect(deliver).not.toHaveBeenCalled();
      endFetch(held);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
      expect(fetches).toHaveLength(2);
    });

    it.each([
      [
        "a refetch in the background",
        ({ queryClient }: ReturnType<typeof createRefreshed>) => {
          void queryClient.refetchQueries();
        },
      ],
      [
        "an earlier refresh",
        ({ execute }: ReturnType<typeof createRefreshed>) => {
          execute(true).release();
        },
      ],
    ])(
      "fetches anew over %s, whose older answer ends nothing",
      async (_running, start) => {
        const refreshed = createRefreshed(Number.POSITIVE_INFINITY);
        const { endFetch, execute, fetches, queryClient } = refreshed;
        const first = execute(false);
        endFetch(held);
        await vi.waitFor(() => expect(first.deliver).toHaveBeenCalled());
        first.release();
        start(refreshed);
        const { deliver } = execute(true);
        expect(fetches).toHaveLength(3);
        const older = buildSourcePage([{ id: "older" }], 1);
        fetches.at(1)?.resolve(older);
        await fetches.at(1)?.promise;
        const newer = buildSourcePage([{ id: "newer" }], 1);
        endFetch(newer);
        await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));
        await vi.waitFor(() => expect(deliver).toHaveBeenCalled());
        expect(deliver.mock.calls).toEqual([
          [{ status: "succeeded", page: newer }],
        ]);
      },
    );

    it("joins the first load still running", async () => {
      const { endFetch, execute, fetches } = createRefreshed(
        Number.POSITIVE_INFINITY,
      );
      execute(false).release();
      const { deliver } = execute(true);
      endFetch(held);
      await vi.waitFor(() =>
        expect(deliver.mock.calls).toEqual([
          [{ status: "succeeded", page: held }],
        ]),
      );
      expect(fetches).toHaveLength(1);
    });

    it("answers a forbidden query again, whatever was written into its cache", async () => {
      const { denied, endFetch, execute, fetches, queryClient } =
        createRefreshed(Number.POSITIVE_INFINITY);
      const first = execute(false);
      fetches.at(0)?.reject(denied);
      await vi.waitFor(() => expect(first.deliver).toHaveBeenCalled());
      first.release();
      queryClient.setQueryData(readSoleQueryKey(queryClient), held);
      const again = execute(true);
      fetches.at(1)?.reject(denied);
      await vi.waitFor(() =>
        expect(again.deliver.mock.calls).toEqual([
          [{ status: "forbidden", cause: denied }],
        ]),
      );
      again.release();
      const granted = execute(true);
      endFetch(held);
      await vi.waitFor(() =>
        expect(granted.deliver.mock.calls).toEqual([
          [{ status: "succeeded", page: held }],
        ]),
      );
    });

    it("remembers a refusal that lands after its release", async () => {
      const { denied, endFetch, execute, fetches, queryClient } =
        createRefreshed(Number.POSITIVE_INFINITY);
      const first = execute(false);
      endFetch(held);
      await vi.waitFor(() => expect(first.deliver).toHaveBeenCalled());
      first.release();
      const refresh = execute(true);
      refresh.release();
      fetches.at(1)?.reject(denied);
      await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(refresh.deliver).not.toHaveBeenCalled();
      queryClient.setQueryData(
        readSoleQueryKey(queryClient),
        buildSourcePage([{ id: "z" }], 1),
      );
      expect(execute(false).deliver.mock.calls).toEqual([
        [{ status: "forbidden", cause: denied }],
      ]);
    });

    it("stays forbidden where a fetch overtaken by the refused one ends after it", async () => {
      const { denied, execute, fetches, queryClient } = createRefreshed(
        Number.POSITIVE_INFINITY,
      );
      const { deliver } = execute(false);
      fetches.at(0)?.resolve(held);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
      void queryClient.refetchQueries();
      void queryClient.refetchQueries();
      fetches.at(2)?.reject(denied);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(2));
      fetches.at(1)?.resolve(held);
      await fetches.at(1)?.promise;
      queryClient.setQueryData(
        readSoleQueryKey(queryClient),
        buildSourcePage([{ id: "z" }], 1),
      );
      expect(execute(false).deliver.mock.calls).toEqual([
        [{ status: "forbidden", cause: denied }],
      ]);
    });

    it("stays forbidden where the fetch joined was somebody else's", async () => {
      const { denied, execute, fetches, queryClient } = createRefreshed(
        Number.POSITIVE_INFINITY,
      );
      const first = execute(false);
      fetches.at(0)?.reject(denied);
      await vi.waitFor(() => expect(first.deliver).toHaveBeenCalled());
      first.release();
      const elsewhere = createDeferred<SourcePage>();
      const prefetch = queryClient.prefetchQuery({
        queryKey: readSoleQueryKey(queryClient),
        queryFn: () => elsewhere.promise,
      });
      const { deliver } = execute(true);
      elsewhere.resolve(held);
      await prefetch;
      await vi.waitFor(() =>
        expect(deliver.mock.calls).toEqual([
          [{ status: "forbidden", cause: denied }],
        ]),
      );
      expect(fetches).toHaveLength(1);
    });

    it("answers with the page held where the fetch is cancelled, and nothing where none is", async () => {
      const { execute, queryClient } = createRefreshed(
        Number.POSITIVE_INFINITY,
      );
      const empty = execute(true);
      await queryClient.cancelQueries();
      expect(empty.deliver).not.toHaveBeenCalled();
      empty.release();
      queryClient.setQueryData(readSoleQueryKey(queryClient), held);
      const { deliver } = execute(true);
      await queryClient.cancelQueries();
      await vi.waitFor(() =>
        expect(deliver.mock.calls).toEqual([
          [{ status: "succeeded", page: held }],
        ]),
      );
    });

    it("says nothing once released, though the fetch ends", async () => {
      const { endFetch, execute, queryClient } = createRefreshed(
        Number.POSITIVE_INFINITY,
      );
      const { deliver, release } = execute(true);
      release();
      endFetch(held);
      await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(deliver).not.toHaveBeenCalled();
    });
  });

  describe("createQuerySource access refused and granted again", () => {
    const denied = new Error("403");
    const written = buildSourcePage([{ id: "a" }], 1);
    /** A page fetched, refused on the next fetch, then written by hand. */
    const refuse = async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: 0 } },
      });
      const fetchPage = vi
        .fn<(request: SourceRequest) => Promise<SourcePage>>()
        .mockResolvedValueOnce(buildSourcePage([{ id: "first" }], 1))
        .mockRejectedValueOnce(denied);
      const built = createSource(
        queryClient,
        fetchPage,
        ["machines"],
        (error) => error === denied,
      );
      const deliver = createDeliverySpy();
      const release = built.execute(buildRequest(), deliver);
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
      await queryClient.refetchQueries();
      queryClient.setQueryData(readSoleQueryKey(queryClient), written);
      // The page, then the refusal; the write says nothing new.
      await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(2));
      expect(readDelivery(deliver, 1)).toEqual({
        status: "forbidden",
        cause: denied,
      });
      deliver.mockClear();
      return { built, deliver, fetchPage, queryClient, release };
    };

    it.each([
      ["the rows written meanwhile", buildSourcePage([{ id: "a" }], 1)],
      ["other rows", buildSourcePage([{ id: "b" }], 1)],
    ])(
      "answers the request still observing with %s",
      async (_rows, granted) => {
        const { deliver, fetchPage, queryClient } = await refuse();
        fetchPage.mockResolvedValue(granted);
        await queryClient.refetchQueries();
        await vi.waitFor(() =>
          expect(deliver.mock.calls).toEqual([
            [{ status: "succeeded", page: granted }],
          ]),
        );
      },
    );

    it.each([
      ["return", "a", false],
      ["return", "b", false],
      ["refresh", "a", true],
      ["refresh", "b", true],
    ])(
      'answers a %s after a release with row %s, where "a" was written meanwhile',
      async (_how, id, refresh) => {
        const { built, fetchPage, release } = await refuse();
        release();
        const granted = buildSourcePage([{ id }], 1);
        fetchPage.mockResolvedValue(granted);
        const deliver = createDeliverySpy();
        built.execute(buildRequest({ refresh }), deliver);
        // A return is told what is known until the fetch ends; a refresh waits.
        expect(deliver.mock.calls).toEqual(
          refresh ? [] : [[{ status: "forbidden", cause: denied }]],
        );
        await vi.waitFor(() =>
          expect(readDelivery(deliver, refresh ? 0 : 1)).toEqual({
            status: "succeeded",
            page: granted,
          }),
        );
        expect(fetchPage).toHaveBeenCalledTimes(3);
      },
    );
  });

  /** A hand-driven observer: the emissions a real client cannot be made to
   * produce on demand, and a `destroy` that does not detach, so the
   * source's own unsubscribe is what has to do the work. */
  const createFakeObserver = () => {
    let listener: ((observation: QueryObservation<SourcePage>) => void) | null =
      null;
    let current: QueryObservation<SourcePage> = {
      status: "pending",
      data: undefined,
      error: null,
    };
    const handle: QueryObserver<SourcePage> = {
      getCurrentResult: () => current,
      subscribe(next) {
        listener = next;
        return () => {
          listener = null;
        };
      },
      refetch: () => Promise.resolve(current),
      destroy: vi.fn(),
    };
    return {
      handle,
      emit(observation: QueryObservation<SourcePage>): void {
        current = observation;
        listener?.(observation);
      },
    };
  };

  const createFakeSource = (
    observer: ReturnType<typeof createFakeObserver>,
    isForbidden?: (error: unknown) => boolean,
  ) =>
    createQuerySource({
      capabilities: endpoint,
      queryKey: ["machines"],
      fetchPage: () => Promise.resolve(buildSourcePage([], 0)),
      createObserver: () => observer.handle,
      ...(isForbidden === undefined ? {} : { isForbidden }),
    });

  describe("createQuerySource observation handling", () => {
    const attach = () => {
      const observer = createFakeObserver();
      const deliver = createDeliverySpy();
      const release = createFakeSource(observer).execute(
        buildRequest(),
        deliver,
      );
      return { observer, deliver, release };
    };

    it("never delivers a pending observation", () => {
      const { deliver } = attach();
      expect(deliver).not.toHaveBeenCalled();
    });

    it("never delivers a success carrying no data", () => {
      const { observer, deliver } = attach();
      observer.emit({ status: "success", data: undefined, error: null });
      expect(deliver).not.toHaveBeenCalled();
    });

    it("delivers a repeated success only when the page changed", () => {
      const { observer, deliver } = attach();
      const first = buildSourcePage([{ id: "a" }], 1);
      observer.emit({ status: "success", data: first, error: null });
      observer.emit({ status: "success", data: first, error: null });
      expect(deliver).toHaveBeenCalledTimes(1);
      observer.emit({
        status: "success",
        data: buildSourcePage([{ id: "b" }], 2),
        error: null,
      });
      expect(deliver).toHaveBeenCalledTimes(2);
      expect(readDelivery(deliver, 1)).toEqual({
        status: "succeeded",
        page: buildSourcePage([{ id: "b" }], 2),
      });
    });

    it("delivers a repeated failure only when the error changed", () => {
      const { observer, deliver } = attach();
      const error = new Error("503");
      observer.emit({ status: "error", data: undefined, error });
      observer.emit({ status: "error", data: undefined, error });
      expect(deliver).toHaveBeenCalledTimes(1);
      observer.emit({
        status: "error",
        data: undefined,
        error: new Error("504"),
      });
      expect(readDelivery(deliver, 1)).toMatchObject({
        status: "failed",
        failure: { reason: "504" },
      });
    });

    it("delivers a recovery after a failure", () => {
      const { observer, deliver } = attach();
      observer.emit({
        status: "error",
        data: undefined,
        error: new Error("503"),
      });
      observer.emit({
        status: "success",
        data: buildSourcePage([{ id: "a" }], 1),
        error: null,
      });
      expect(deliver.mock.calls.map(([delivered]) => delivered.status)).toEqual(
        ["failed", "succeeded"],
      );
    });

    it("delivers the observation already current when it attaches", () => {
      const observer = createFakeObserver();
      observer.emit({
        status: "success",
        data: buildSourcePage([{ id: "a" }], 1),
        error: null,
      });
      const deliver = createDeliverySpy();
      createFakeSource(observer).execute(buildRequest(), deliver);
      expect(deliver).toHaveBeenCalledTimes(1);
    });

    it("unsubscribes and destroys the observer on release", () => {
      const { observer, deliver, release } = attach();
      release();
      expect(observer.handle.destroy).toHaveBeenCalledTimes(1);
      observer.emit({
        status: "success",
        data: buildSourcePage([{ id: "a" }], 1),
        error: null,
      });
      expect(deliver).not.toHaveBeenCalled();
    });
  });

  describe("an error the application reads as forbidden", () => {
    const forbidden = new Error("403");
    const deliverError = (isForbidden: (error: unknown) => boolean) => {
      const observer = createFakeObserver();
      const deliver = createDeliverySpy();
      createFakeSource(observer, isForbidden).execute(buildRequest(), deliver);
      observer.emit({ status: "error", data: undefined, error: forbidden });
      return readDelivery(deliver, 0);
    };

    it("delivers forbidden, with the error as its cause and no reason", () => {
      expect(deliverError((error) => error === forbidden)).toEqual({
        status: "forbidden",
        cause: forbidden,
      });
    });

    it("delivers a failure where the check answers no", () => {
      expect(deliverError(() => false)).toMatchObject({
        status: "failed",
        failure: { reason: "403", cause: forbidden },
      });
    });

    it("delivers a failure where the check throws", () => {
      expect(
        deliverError(() => {
          throw new Error("the check broke");
        }),
      ).toMatchObject({ status: "failed", failure: { reason: "403" } });
    });
  });
});

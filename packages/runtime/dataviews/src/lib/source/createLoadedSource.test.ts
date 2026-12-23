import { describe, expect, it, vi } from "vitest";
import {
  buildPage,
  createDeferred,
  declare,
  declareSort,
  readId,
  settleCalls,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import {
  createDataViewsProvider,
  type DataViewsProvider,
} from "../provider/index.js";
import { DEFAULT_WINDOW, EMPTY_SLICE, type Query } from "../query/index.js";
import createLoadedSource from "./createLoadedSource.js";
import type { LoadedAnswer, LoadedSourceConfig } from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "name", kind: "text" },
    { field: "cpu", kind: "number" },
  ],
});

const capabilities = declare({
  filter: { name: ["contains"], cpu: ["gte"] },
  search: { fields: ["name"] },
  sort: declareSort(["cpu"], 1),
  counts: { pageable: "exact", matched: "exact" },
});

/** The query a provider starts on, and one a search moves it to. */
const FIRST: Query = { slice: EMPTY_SLICE, window: DEFAULT_WINDOW };
const SEARCHED: Query = {
  slice: { ...EMPTY_SLICE, search: "web" },
  window: DEFAULT_WINDOW,
};

/** What a loader returns: the rows of these identities, for one query. */
const answer = (query: Query, ...ids: readonly string[]): LoadedAnswer => ({
  query,
  page: buildPage(ids.map((id) => ({ id }))),
});

/** The status a reader sees, and the identities of the rows beside it. */
const readShown = (
  provider: DataViewsProvider<typeof machines.schema.fields>,
) => {
  const { outcome, rows } = provider.store.result.state.get();
  return [outcome.status, ...rows.ids];
};

/** The failure a reader sees, or nothing. */
const readFailure = (
  provider: DataViewsProvider<typeof machines.schema.fields>,
) => {
  const { problem } = provider.store.result.state.get().outcome;
  return problem?.status === "failed" ? problem.failure : null;
};

/** A provider over a loaded source: by default the first query's one row. */
const load = (config: Partial<LoadedSourceConfig> = {}) => {
  const source = createLoadedSource({
    capabilities,
    loaded: answer(FIRST, "a"),
    ...config,
  });
  const createProvider = () =>
    createDataViewsProvider({ collection: machines, source });
  return { source, provider: createProvider(), createProvider };
};

describe("createLoadedSource", () => {
  describe("createLoadedSource first answer", () => {
    it("is drawn as the provider is built and once observed, with no request", () => {
      const reload = vi.fn(() => Promise.resolve());
      const { provider } = load({ reload });
      expect(readShown(provider)).toEqual(["ready", "a"]);
      const release = provider.observe();
      expect(readShown(provider)).toEqual(["ready", "a"]);
      expect(reload).not.toHaveBeenCalled();
      release();
    });

    it("is for the query asked, whatever the order of its filters", () => {
      const byName = {
        field: "name",
        operator: "contains",
        operands: ["web"],
      } as const;
      const byCpu = { field: "cpu", operator: "gte", operands: [4] } as const;
      const source = createLoadedSource({
        capabilities,
        loaded: answer(
          { ...FIRST, slice: { ...EMPTY_SLICE, filter: [byCpu, byName] } },
          "a",
        ),
      });
      const provider = createDataViewsProvider({
        collection: machines,
        source,
        initialState: { query: "name__contains=web&cpu__gte=4" },
      });
      expect(readShown(provider)).toEqual(["ready", "a"]);
    });

    it("leaves a provider on another query waiting for its own", () => {
      const { source, provider } = load({ loaded: answer(SEARCHED, "b") });
      expect(readShown(provider)).toEqual(["idle"]);
      const release = provider.observe();
      expect(readShown(provider)).toEqual(["pending"]);
      source.accept(answer(FIRST, "a"));
      expect(readShown(provider)).toEqual(["ready", "a"]);
      release();
    });

    it("freezes the declaration it was handed", () => {
      const { source } = load();
      expect(source.capabilities).toEqual(capabilities);
      expect(Object.isFrozen(source.capabilities)).toBe(true);
    });
  });

  describe("createLoadedSource accept", () => {
    it("keeps the rows pending over a new query until its page is accepted", () => {
      const { source, provider } = load();
      const release = provider.observe();
      provider.store.query.setSearch("web");
      expect(readShown(provider)).toEqual(["pending", "a"]);
      // A page for another query changes nothing.
      source.accept(answer(FIRST, "z"));
      expect(readShown(provider)).toEqual(["pending", "a"]);
      source.accept(answer(SEARCHED, "b"));
      expect(readShown(provider)).toEqual(["ready", "b"]);
      release();
    });

    it("redraws the query shown when a newer page of it is accepted", () => {
      const { source, provider } = load();
      const release = provider.observe();
      source.accept(answer(FIRST, "a", "c"));
      expect(readShown(provider)).toEqual(["ready", "a", "c"]);
      release();
    });

    it("publishes nothing for the answer it holds, handed over again", () => {
      const loaded = answer(FIRST, "a");
      const { source, provider } = load({ loaded });
      const release = provider.observe();
      const before = provider.store.result.state.get();
      source.accept(loaded);
      expect(provider.store.result.state.get()).toBe(before);
      release();
    });

    it("skips a request an earlier delivery of the same answer released", () => {
      const { source } = load({ loaded: answer(SEARCHED, "b") });
      const request = { requestId: "r1", ...FIRST, facets: [], refresh: false };
      const second = vi.fn();
      let releaseSecond = (): void => {};
      source.execute(request, () => releaseSecond());
      releaseSecond = source.execute(request, second);
      source.accept(answer(FIRST, "a"));
      expect(second).not.toHaveBeenCalled();
    });

    it("reaches nobody once the request is released", () => {
      const { source, provider } = load();
      provider.observe()();
      source.accept(answer(FIRST, "z"));
      expect(readShown(provider)).toEqual(["ready", "a"]);
    });
  });

  describe("createLoadedSource refresh", () => {
    it("shows refreshing while it reloads, then the page accepted", async () => {
      const loading = createDeferred<void>();
      const reload = vi.fn(async () => {
        await loading.promise;
        source.accept(answer(FIRST, "a", "c"));
      });
      const { source, provider } = load({ reload });
      const release = provider.observe();
      provider.refresh();
      expect(readShown(provider)).toEqual(["refreshing", "a"]);
      loading.resolve();
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["ready", "a", "c"]);
      expect(reload).toHaveBeenCalledTimes(1);
      release();
    });

    it("ends with the page held where the reload brought nothing", async () => {
      const reload = vi.fn(() => Promise.resolve());
      const { provider } = load({ reload });
      const release = provider.observe();
      provider.refresh();
      expect(readShown(provider)).toEqual(["refreshing", "a"]);
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["ready", "a"]);
      release();
    });

    it("fails, naming both queries, where the reload brought another query's page", async () => {
      const resized: Query = {
        ...FIRST,
        window: { ...DEFAULT_WINDOW, size: 25 },
      };
      const reload = vi.fn(async () => source.accept(answer(resized, "z")));
      const { source, provider } = load({ reload });
      const release = provider.observe();
      provider.refresh();
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["refresh-failed", "a"]);
      const { cause } = readFailure(provider) ?? {};
      const named = cause instanceof Error ? String(cause.cause) : "";
      expect(named).toContain('"size":50');
      expect(named).toContain('"size":25');

      // A page that arrives later still answers.
      source.accept(answer(FIRST, "c"));
      expect(readShown(provider)).toEqual(["ready", "c"]);
      release();
    });

    it.each([
      ["rejects", () => Promise.reject(new Error("offline"))],
      [
        "throws",
        () => {
          throw new Error("offline");
        },
      ],
    ])("keeps the rows and says why where the reload %s", async (_how, act) => {
      const reload = vi.fn<() => Promise<unknown>>(act);
      const { provider } = load({ reload });
      const release = provider.observe();
      provider.refresh();
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["refresh-failed", "a"]);
      expect(readFailure(provider)?.reason).toBe("offline");
      release();
    });

    it("stays with the page accepted where the reload then rejects", async () => {
      const reload = vi.fn(async () => {
        source.accept(answer(FIRST, "c"));
        throw new Error("offline");
      });
      const { source, provider } = load({ reload });
      const release = provider.observe();
      provider.refresh();
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["ready", "c"]);
      release();
    });

    it("says nothing to a request released before its reload ends", async () => {
      const reload = vi.fn(() => Promise.resolve());
      const { source } = load({ reload });
      const deliver = vi.fn();
      source.execute(
        { requestId: "r1", ...FIRST, facets: [], refresh: true },
        deliver,
      )();
      await settleCalls(reload);
      expect(deliver).not.toHaveBeenCalled();
    });

    it("reloads while the page of a new query is still on its way", async () => {
      const reload = vi.fn(async () => source.accept(answer(SEARCHED, "b")));
      const { source, provider } = load({ reload });
      const release = provider.observe();
      provider.store.query.setSearch("web");
      expect(reload).not.toHaveBeenCalled();
      provider.refresh();
      await settleCalls(reload);
      expect(reload).toHaveBeenCalledTimes(1);
      expect(readShown(provider)).toEqual(["ready", "b"]);
      release();
    });

    it("answers with the page held, at once, without a reload", () => {
      const { provider } = load();
      provider.refresh();
      expect(readShown(provider)).toEqual(["ready", "a"]);
      const release = provider.observe();
      provider.refresh();
      expect(readShown(provider)).toEqual(["ready", "a"]);
      release();
    });

    it("waits for the first observer to reload, asked before it", async () => {
      const reload = vi.fn(() => Promise.resolve());
      const { provider } = load({ reload });
      provider.refresh();
      expect(reload).not.toHaveBeenCalled();
      const release = provider.observe();
      expect(reload).toHaveBeenCalledTimes(1);
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["ready", "a"]);
      release();
    });

    it("tells nobody of a reload that ends once the query moved on", async () => {
      const loading = createDeferred<void>();
      const reload = vi.fn(() => loading.promise);
      const { provider } = load({ reload });
      const release = provider.observe();
      provider.refresh();
      provider.store.query.setSearch("web");
      loading.reject(new Error("offline"));
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["pending", "a"]);
      release();
    });

    it("reloads for each of two providers on different queries", async () => {
      const reload = vi.fn(() => Promise.resolve());
      const { source, provider, createProvider } = load({ reload });
      const other = createProvider();
      const releases = [provider.observe(), other.observe()];
      provider.store.query.setSearch("web");
      source.accept(answer(SEARCHED, "b"));
      other.refresh();
      await settleCalls(reload);
      expect(reload).toHaveBeenCalledTimes(1);
      expect(readShown(other)).toEqual(["refresh-failed", "a"]);
      expect(readShown(provider)).toEqual(["ready", "b"]);
      for (const release of releases) {
        release();
      }
    });
  });

  describe("createLoadedSource failed load", () => {
    it("says why the loader failed, and a refresh loads again", async () => {
      const reload = vi.fn(async () => source.accept(answer(FIRST, "a")));
      const { source, provider } = load({
        loaded: { query: FIRST, failure: "the inventory is down" },
        reload,
      });
      expect(readShown(provider)).toEqual(["failed"]);
      expect(readFailure(provider)?.reason).toBe("the inventory is down");
      const release = provider.observe();
      expect(readShown(provider)).toEqual(["failed"]);
      expect(reload).not.toHaveBeenCalled();
      provider.refresh();
      await settleCalls(reload);
      expect(readShown(provider)).toEqual(["ready", "a"]);
      expect(reload).toHaveBeenCalledTimes(1);
      release();
    });
  });
});

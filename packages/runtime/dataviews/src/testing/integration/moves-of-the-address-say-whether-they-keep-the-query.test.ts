/**
 * Each move the provider makes of the address says whether the address still
 * asks for the query it asked for before, so a router that loads its rows by
 * address loads none it has already. A respelling keeps the query, and so does
 * a saved view opened over its own; whatever changes the rows does not.
 */

import { describe, expect, it, vi } from "vitest";
import {
  buildPage,
  buildStoredView,
  createManualSource,
  createRecordingNavigation,
  createStandInViewStore,
  declare,
  declareSort,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import type { NavigationAdapter } from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";
import { createLoadedSource } from "../../lib/source/index.js";
import { createSavedViews } from "../../lib/views/index.js";
import { decodeQuery } from "../../lib/wire/index.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "cores", kind: "number" },
  ],
});

/** The view stored over the query `status=failed`. */
const failed = buildStoredView();

/** An observed provider over an address, and each move it made of it. */
const build = (
  params: string,
  config: { readonly query?: string; readonly lags?: boolean } = {},
) => {
  const recording = createRecordingNavigation({ params });
  const navigate = vi.fn<NavigationAdapter["navigate"]>((next, options) => {
    if (config.lags !== true) {
      recording.navigation.navigate(next, options);
    }
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities: declare({
        filter: { status: ["isAny"] },
        sort: declareSort(["cores"]),
      }),
    }).source,
    navigation: { ...recording.navigation, navigate },
    views: createSavedViews(
      createStandInViewStore({
        list: async () => ({ views: [failed], unreadable: [] }),
        get: async () => ({ status: "found", view: failed }),
      }),
    ),
    ...(config.query === undefined
      ? {}
      : { initialState: { query: config.query } }),
  });
  observeUntilFinished(provider);
  /** The moves since the last call: where to, how, and whether it keeps. */
  const takeMoves = () =>
    navigate.mock.calls
      .splice(0)
      .map(([next, { history, keepsQuery }]) => [
        next.toString(),
        history,
        keepsQuery,
      ]);
  const filterBy = (status: string) =>
    provider.store.query.setPredicate({
      field: "status",
      operator: "isAny",
      operands: [status],
    });
  return { ...recording, filterBy, provider, takeMoves };
};

/**
 * A provider over a router that loads its rows by address and moves without
 * loading where the query is kept. Its loader reads a bare address as the
 * initial state, as the provider does when it starts. The page opened stands on
 * a bare one in the history.
 */
const buildLoading = (opened: string, initial?: string) => {
  const capabilities = declare({ filter: { status: ["isAny"] } });
  const load = vi.fn((address: string) => {
    const { slice, window } = decodeQuery({
      schema: machines.schema,
      params: new URLSearchParams(address || initial),
      capabilities,
    });
    const id = slice.filter.length === 0 ? "every" : "failed";
    return { query: { slice, window }, page: buildPage([{ id }]) };
  });
  const recording = createRecordingNavigation({ params: "" });
  recording.navigation.navigate(new URLSearchParams(opened), {
    history: "push",
    keepsQuery: false,
  });
  const source = createLoadedSource({ loaded: load(opened), capabilities });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation: {
      ...recording.navigation,
      navigate: (next, options) => {
        recording.navigation.navigate(next, options);
        if (!options.keepsQuery) {
          source.accept(load(next.toString()));
        }
      },
    },
    ...(initial === undefined ? {} : { initialState: { query: initial } }),
  });
  observeUntilFinished(provider);
  /** Where the reader stands, and what the table shows there. */
  const read = () => {
    const { outcome, rows } = provider.store.result.state.get();
    return [recording.navigation.read().toString(), outcome.status, rows.ids];
  };
  /** Make a move of the router's own to a bare address, its rows loaded first. */
  const arrive = (move: "move" | "back") => {
    source.accept(load(""));
    recording[move]("");
  };
  return { arrive, load, provider, read };
};

describe("moves of the address say whether they keep the query", () => {
  it.each([
    ["a bare address", "", "page=1&size=50"],
    ["a partial address", "size=5", "page=1&size=5"],
    [
      "a table's arrangement in the address",
      "page=1&size=50&table.t.hidden=cores",
      "page=1&size=50",
    ],
  ])("keeps it as it respells %s", (_name, params, spelled) => {
    expect(build(params).takeMoves()).toEqual([[spelled, "replace", true]]);
  });

  it("does not keep it where an initial state filters over a bare address", () => {
    expect(build("", { query: "status=failed" }).takeMoves()).toEqual([
      ["status=failed&page=1&size=50", "replace", false],
    ]);
  });

  it("does not keep it where an address names only a view beside an initial query", () => {
    expect(build("view=v1", { query: "status=failed" }).takeMoves()).toEqual([
      ["view=v1&page=1&size=50", "replace", false],
    ]);
  });

  it("does not keep it as a filter, a sort or a page changes", () => {
    const { filterBy, provider, takeMoves } = build("page=1&size=50");
    filterBy("failed");
    provider.store.query.setSort([{ field: "cores", direction: "desc" }]);
    provider.store.query.navigateWindow({ page: 2, cursor: null });
    expect(takeMoves().map(([, , keepsQuery]) => keepsQuery)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("does not keep it as a refused filter is cleared, which lets the rows in", () => {
    const { provider, takeMoves } = build("status=melted&page=1&size=50");
    provider.store.query.clear(["filter"]);
    expect(takeMoves()).toEqual([["page=1&size=50", "push", false]]);
  });

  it("keeps it as a view over the same query is opened and left, and Back over it moves nothing", async () => {
    const { back, forward, navigation, provider, takeMoves } = build(
      "status=failed&page=1&size=50",
    );
    await provider.views?.open(failed.id);
    expect(takeMoves()).toEqual([
      ["view=v1&status=failed&page=1&size=50", "push", true],
    ]);
    back();
    expect(navigation.read().get("view")).toBeNull();
    forward();
    expect(navigation.read().get("view")).toBe("v1");
    expect(takeMoves()).toEqual([]);
    await provider.views?.remove();
    expect(takeMoves()).toEqual([
      ["status=failed&page=1&size=50", "replace", true],
    ]);
  });

  it("does not keep it as a view over another query is opened", async () => {
    const { provider, takeMoves } = build("page=1&size=50");
    await provider.views?.open(failed.id);
    expect(takeMoves()).toEqual([
      ["view=v1&status=failed&page=1&size=50", "push", false],
    ]);
  });

  it("compares with the move still under way, which the next one overtakes", async () => {
    const { filterBy, provider, takeMoves } = build("page=1&size=50", {
      lags: true,
    });
    filterBy("failed");
    await provider.views?.open(failed.id);
    expect(takeMoves()).toEqual([
      ["status=failed&page=1&size=50", "push", false],
      ["view=v1&status=failed&page=1&size=50", "push", true],
    ]);
  });

  it.each([
    ["a link", "move"],
    ["Back", "back"],
  ] as const)(
    "does not keep it as a bare address reached by %s is left, which a loader may read as the initial state",
    async (_name, move) => {
      const { arrive, read } = buildLoading("status=running", "status=failed");
      arrive(move);
      await vi.waitFor(() =>
        expect(read()).toEqual(["page=1&size=50", "ready", ["every"]]),
      );
    },
  );

  it("loads a bare address once without an initial query", async () => {
    const { arrive, load, read } = buildLoading("status=running");
    load.mockClear();
    arrive("move");
    await vi.waitFor(() =>
      expect(read()).toEqual(["page=1&size=50", "ready", ["every"]]),
    );
    expect(load).toHaveBeenCalledOnce();
  });

  it("spells the query in full as the last refused filter is removed, for a loader that reads a bare address as the initial state", async () => {
    const { provider, read } = buildLoading("status=melted", "status=failed");
    readProviderHost(provider).clearRefused("status");
    await vi.waitFor(() =>
      expect(read()).toEqual(["page=1&size=50", "ready", ["every"]]),
    );
  });

  it("keeps the view an address names as its last refused filter is removed", () => {
    const { provider, takeMoves } = build("view=v1&status=melted", {
      query: "status=failed",
    });
    expect(takeMoves()).toEqual([]);
    readProviderHost(provider).clearRefused("status");
    expect(takeMoves()).toEqual([["view=v1&page=1&size=50", "push", false]]);
  });
});

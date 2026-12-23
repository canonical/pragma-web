import { describe, expect, it, vi } from "vitest";
import { buildRowModel, readId } from "../../../testing/index.js";
import {
  createQueryCoordinator,
  type DataViewsState,
} from "../coordinator/index.js";
import { createBatch, createChannel } from "../observable/index.js";
import { createPresentation } from "../presentation/index.js";
import type { QueryIssue } from "../result/index.js";
import { EMPTY_ROW_MODEL, type RowModel } from "../rows/index.js";
import { createSelection } from "../selection/index.js";
import createProviderStore from "./createProviderStore.js";

const REFUSED: QueryIssue = {
  parameter: "status",
  field: "status",
  code: "invalid",
  reason: "nope",
};

/** A store over bare parts, its commands moving them by hand. */
const createHarness = () => {
  const batch = createBatch();
  const state = createChannel<DataViewsState<{ id: string }>>(
    createQueryCoordinator<{ id: string }>().state,
  );
  const view = createChannel<string | null>(null);
  const refused = createChannel<readonly QueryIssue[]>([]);
  const rows = createChannel<RowModel<{ id: string }>>(EMPTY_ROW_MODEL);
  const selection = createSelection();
  const presentation = createPresentation();
  const listRefusals = vi.fn(() => []);
  const spellHref = vi.fn(() => "/machines?page=1");
  const store = createProviderStore({
    batch,
    state,
    view,
    refused,
    rows,
    selection,
    presentation,
    commands: {
      // One command that moves two parts of the query group.
      setSearch: () => {
        view.set("v1");
        refused.set([REFUSED]);
        return [];
      },
      setSort: () => [],
      setGroup: () => [],
      setCollapsed: () => [],
      navigateWindow: () => [],
      setPredicate: () => [],
      addPredicate: () => [],
      removePredicate: () => [],
      editPredicates: () => [],
      clear: () => [],
      listRefusals,
      spellHref,
    },
    // One reset that moves two groups.
    reset: () => {
      view.set("v3");
      selection.set(["m-1"]);
      return true;
    },
    listChanges: () => ["query"],
    listResetRefusals: () => [],
    spellResetHref: () => null,
    readSnapshot: () => ({ query: "page=1" }),
  });
  return { store, state, view, refused, rows, selection, listRefusals };
};

describe("createProviderStore", () => {
  it("projects each group from its parts, keeping its identity while they stand", () => {
    const { store, view, rows } = createHarness();
    const query = store.query.state.get();
    const answer = store.result.state.get();
    expect(query).toMatchObject({ view: null, refused: [] });
    expect(answer).toMatchObject({ generation: 1, rows: EMPTY_ROW_MODEL });
    view.set("v2");
    expect(store.query.state.get().view).toBe("v2");
    expect(store.result.state.get()).toBe(answer);
    const model = buildRowModel({ identify: readId, rows: [{ id: "m-1" }] });
    rows.set(model);
    expect(store.result.state.get().rows).toBe(model);
    expect(store.query.state.get()).not.toBe(query);
    expect(Object.isFrozen(store.query.state.get())).toBe(true);
  });

  it("commits a command once, however many parts it moves", () => {
    const { store } = createHarness();
    let heard = 0;
    store.query.state.subscribe(() => {
      heard += 1;
      expect(store.query.state.get()).toMatchObject({
        view: "v1",
        refused: [REFUSED],
      });
    });
    expect(store.query.setSearch("web")).toEqual([]);
    expect(heard).toBe(1);
  });

  it("resets in one commit, and hands its reading through", () => {
    const { store } = createHarness();
    const heard: (string | null)[] = [];
    store.query.state.subscribe(() => {
      heard.push(store.query.state.get().view);
      expect(store.selection.state.get().ids).toEqual(new Set(["m-1"]));
    });
    expect(store.listChanges()).toEqual(["query"]);
    expect(store.reset()).toBe(true);
    expect(heard).toEqual(["v3"]);
  });

  it("edits the selection in one commit each, answering whether it changed", () => {
    const { store } = createHarness();
    let heard = 0;
    store.selection.state.subscribe(() => {
      heard += 1;
    });
    expect(store.selection.set(["m-1"])).toBe(true);
    expect(store.selection.add(["m-1"])).toBe(false);
    expect(store.selection.state.get().ids).toEqual(new Set(["m-1"]));
    expect(heard).toBe(1);
  });

  it("arranges the preferences, and hands its reads through", () => {
    const { store, listRefusals } = createHarness();
    expect(store.preferences.arrange({ "table.t.width.name": 80 })).toBe(true);
    expect(store.preferences.state.get().presentation).toEqual({
      "table.t.width.name": 80,
    });
    store.preferences.refresh();
    const query = store.query.state.get();
    expect(store.query.listRefusals(query)).toEqual([]);
    expect(listRefusals).toHaveBeenCalledWith(query);
    expect(store.query.spellHref(query)).toBe("/machines?page=1");
    expect(store.readSnapshot()).toEqual({ query: "page=1" });
  });
});

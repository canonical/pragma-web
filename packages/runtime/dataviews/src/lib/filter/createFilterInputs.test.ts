import { describe, expect, it, vi } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "../navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../provider/index.js";
import { canonicalizeSlice } from "../query/index.js";
import createFilterInputs from "./createFilterInputs.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "cancelled"] },
    { field: "cpu", kind: "number", min: 0, max: 64 },
    { field: "owner", kind: "presence" },
    { field: "updated", kind: "date" },
    { field: "name", kind: "text" },
  ],
});

/** A provider whose source executes every filter, over an empty page. */
const createProvider = (navigation?: NavigationAdapter) =>
  createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities: declare({
        filter: {
          status: ["isAny"],
          cpu: ["gte", "lte"],
          owner: ["isSet"],
          updated: ["gte", "lte"],
        },
        sort: declareSort(["cpu"]),
      }),
      answer: answerWith([]),
    }).source,
    ...(navigation === undefined ? {} : { navigation }),
  });

describe("createFilterInputs", () => {
  it("builds one handle per field and legal operator", () => {
    const { handles } = createFilterInputs({ provider: createProvider() });
    expect(Object.keys(handles).sort()).toEqual([
      "cpu",
      "name",
      "owner",
      "status",
      "updated",
    ]);
    expect(Object.keys(handles.cpu).sort()).toEqual(["gte", "lte"]);
    expect(Object.keys(handles.name)).toEqual([
      "is",
      "isNot",
      "contains",
      "notContains",
      "startsWith",
      "endsWith",
    ]);
    expect(Object.keys(handles.status)).toEqual(["isAny", "isNone"]);
    // The adoption stays with the records: a root's handle cannot impose
    // a predicate the query does not hold.
    expect(handles.cpu.gte).not.toHaveProperty("setApplied");
  });

  it("routes a valid edit to the provider's query as a request", () => {
    const p = createProvider();
    const { handles } = createFilterInputs({ provider: p });
    handles.cpu.gte.edit("4");
    expect(p.store.query.state.get().slice.filter).toEqual([
      { field: "cpu", operator: "gte", operands: [4] },
    ]);
    expect(p.store.result.state.get().outcome.status).toBe("pending");
    expect(handles.cpu.gte.state.get().feedback).toEqual({
      status: "applied",
    });
  });

  it("refuses an edit the source cannot execute and moves nothing", () => {
    const navigation = createMemoryNavigation();
    const p = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
      }).source,
      navigation,
    });
    const release = p.observe();
    const before = readProviderHost(p).state.get();
    const { handles } = createFilterInputs({ provider: p });
    handles.cpu.gte.edit("4");
    expect(handles.cpu.gte.state.get().feedback).toMatchObject({
      status: "refused",
      refusals: [{ part: "filter", code: "undeclared-field", field: "cpu" }],
    });
    expect(readProviderHost(p).state.get()).toBe(before);
    expect(navigation.read().has("cpu__gte")).toBe(false);
    release();
  });

  it("keeps the records apart per set: two sets share the query, not the input", () => {
    const p = createProvider();
    const one = createFilterInputs({ provider: p });
    const two = createFilterInputs({ provider: p });
    const stopOne = one.observe();
    const stopTwo = two.observe();
    // Typing `1e` in one window shows the broken input in that window only.
    one.handles.cpu.gte.edit("1e");
    expect(one.handles.cpu.gte.state.get().feedback.status).toBe("invalid");
    expect(two.handles.cpu.gte.state.get().feedback.status).toBe("none");
    expect(two.handles.cpu.gte.state.get().input).toBe("");
    // A valid edit in one reaches the query, and the other's mirror.
    one.handles.cpu.gte.edit("4");
    expect(two.handles.cpu.gte.applied.get()).toEqual({
      kind: "value",
      value: 4,
    });
    expect(two.handles.cpu.gte.state.get().input).toBe("4");
    // The editor keeps its own feedback; the mirror shows none.
    expect(one.handles.cpu.gte.state.get().feedback).toEqual({
      status: "applied",
    });
    expect(two.handles.cpu.gte.state.get().feedback).toEqual({
      status: "none",
    });
    stopOne();
    stopTwo();
  });

  it("tells once of an edit or a move, however many records it changed", () => {
    const p = createProvider();
    const inputs = createFilterInputs({ provider: p });
    const stop = inputs.observe();
    const listener = vi.fn();
    inputs.changes.subscribe(listener);
    inputs.handles.cpu.gte.edit("4");
    expect(listener).toHaveBeenCalledTimes(1);
    p.store.query.editPredicates({
      remove: [{ field: "cpu", operator: "gte", nth: 0 }],
      add: [
        { field: "cpu", operator: "lte", operands: [8] },
        { field: "status", operator: "isAny", operands: ["failed"] },
      ],
    });
    expect(listener).toHaveBeenCalledTimes(2);
    // A move that changes no record is none of theirs.
    p.store.query.setSort([{ field: "cpu", direction: "asc" }]);
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
  });

  it("follows the query while observing, and catches up when it starts", () => {
    const p = createProvider();
    const host = readProviderHost(p);
    const inputs = createFilterInputs({ provider: p });
    // Moved before anything followed it: seen on observe.
    host.adopt(
      {
        slice: {
          filter: [
            { field: "status", operator: "isAny", operands: ["failed"] },
          ],
          search: null,
          sort: [],
          group: [],
        },
        window: p.store.query.state.get().window,
      },
      "adopt",
      null,
    );
    expect(inputs.handles.status.isAny.applied.get()).toEqual({
      kind: "empty",
    });
    const stop = inputs.observe();
    expect(inputs.handles.status.isAny.applied.get()).toEqual({
      kind: "value",
      value: new Set(["failed"]),
    });
    // Moved while following: adopted at once, stale input discarded.
    inputs.handles.cpu.gte.edit("nope");
    host.adopt(
      {
        slice: {
          filter: [{ field: "cpu", operator: "gte", operands: [8] }],
          search: null,
          sort: [],
          group: [],
        },
        window: p.store.query.state.get().window,
      },
      "adopt",
      null,
    );
    expect(inputs.handles.status.isAny.applied.get()).toEqual({
      kind: "empty",
    });
    expect(inputs.handles.cpu.gte.state.get()).toEqual({
      input: "8",
      feedback: { status: "none" },
    });
    expect(inputs.handles.cpu.gte.applied.get()).toEqual({
      kind: "value",
      value: 8,
    });
    // Released: the query moves on without the records.
    stop();
    p.store.reset();
    expect(inputs.handles.cpu.gte.applied.get()).toEqual({
      kind: "value",
      value: 8,
    });
  });

  it("hands each record the first conjunct its address holds", () => {
    const p = createProvider();
    const host = readProviderHost(p);
    host.adopt(
      {
        slice: {
          filter: [
            { field: "cpu", operator: "gte", operands: [8] },
            { field: "cpu", operator: "gte", operands: [4] },
          ],
          search: null,
          sort: [],
          group: [],
        },
        window: p.store.query.state.get().window,
      },
      "adopt",
      null,
    );
    const inputs = createFilterInputs({ provider: p });
    expect(inputs.handles.cpu.gte.applied.get()).toEqual({
      kind: "value",
      value: 4,
    });
    expect(inputs.handles.cpu.gte.state.get().input).toBe("4");
  });

  describe("further conjuncts", () => {
    const observeAt = (params: string) => {
      const navigation = createMemoryNavigation({ params });
      const p = createProvider(navigation);
      const release = p.observe();
      const host = readProviderHost(p);
      const inputs = createFilterInputs({ provider: p });
      const stop = inputs.observe();
      return {
        navigation,
        p,
        host,
        bound: inputs.handles.cpu.gte,
        stop: () => {
          stop();
          release();
        },
      };
    };

    it("publishes the conjuncts a handle does not edit, read-only", () => {
      const { bound, stop } = observeAt(
        "cpu__gte=8&cpu__gte__1=4&page=1&size=50",
      );
      expect(bound.applied.get()).toEqual({ kind: "value", value: 4 });
      expect(bound.others.get()).toEqual([{ nth: 1, operands: [8] }]);
      expect(Object.isFrozen(bound.others)).toBe(true);
      expect(bound.others).not.toHaveProperty("set");
      expect(bound.nth.get()).toBe(0);
      expect(bound.nth).not.toHaveProperty("set");
      stop();
    });

    it("keeps the handle on its conjunct when canonical order moves it", () => {
      const { p, bound, stop } = observeAt(
        "cpu__gte=4&cpu__gte__1=8&page=1&size=50",
      );
      // Canonical order reads numbers as text, so 9 now sorts after 8.
      bound.edit("9");
      expect(bound.state.get()).toEqual({
        input: "9",
        feedback: { status: "applied" },
      });
      expect(bound.others.get()).toEqual([{ nth: 0, operands: [8] }]);
      expect(bound.nth.get()).toBe(1);
      bound.edit("2");
      expect(canonicalizeSlice(p.store.query.state.get().slice).filter).toEqual(
        [
          { field: "cpu", operator: "gte", operands: [2] },
          { field: "cpu", operator: "gte", operands: [8] },
        ],
      );
      expect(bound.others.get()).toEqual([{ nth: 1, operands: [8] }]);
      expect(bound.nth.get()).toBe(0);
      stop();
    });

    it("promotes the next conjunct when the handle clears its own", () => {
      const { p, bound, stop } = observeAt(
        "cpu__gte=4&cpu__gte__1=8&page=1&size=50",
      );
      expect(bound.clear()).toEqual([]);
      expect(p.store.query.state.get().slice.filter).toEqual([
        { field: "cpu", operator: "gte", operands: [8] },
      ]);
      expect(bound.state.get().input).toBe("8");
      expect(bound.others.get()).toEqual([]);
      stop();
    });

    it("takes the first conjunct again when the location moves", () => {
      const { navigation, bound, stop } = observeAt(
        "cpu__gte=4&cpu__gte__1=8&page=1&size=50",
      );
      bound.edit("9");
      // The handle's conjunct still stands, second; a move of the location
      // is a fresh reading, and the first conjunct is the handle's again.
      navigation.navigate(
        new URLSearchParams("cpu__gte=5&cpu__gte__1=9&page=1&size=50"),
        { history: "replace", keepsQuery: false },
      );
      expect(bound.state.get()).toEqual({
        input: "5",
        feedback: { status: "none" },
      });
      expect(bound.others.get()).toEqual([{ nth: 1, operands: [9] }]);
      stop();
    });

    it("publishes them only when they move", () => {
      const { p, host, bound, stop } = observeAt(
        "cpu__gte=4&cpu__gte__1=8&page=1&size=50",
      );
      const seen = vi.fn();
      bound.others.subscribe(seen);
      p.store.query.setSort([{ field: "cpu", direction: "desc" }]);
      host.setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
      expect(seen).not.toHaveBeenCalled();
      host.setPredicate({ field: "cpu", operator: "gte", operands: [6] }, 1);
      expect(bound.others.get()).toEqual([{ nth: 1, operands: [6] }]);
      expect(seen).toHaveBeenCalledTimes(1);
      stop();
    });
  });

  it("ends every input session on a move of the location, the predicate kept or not", () => {
    const navigation = createMemoryNavigation({
      params: "cpu__gte=4&page=1&size=50",
    });
    const p = createProvider(navigation);
    const release = p.observe();
    const inputs = createFilterInputs({ provider: p });
    const stop = inputs.observe();
    inputs.handles.cpu.gte.edit("4e");
    expect(inputs.handles.cpu.gte.state.get().input).toBe("4e");
    // Back to the same bound on another page: the half-typed value goes.
    navigation.navigate(new URLSearchParams("cpu__gte=4&page=2&size=50"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(inputs.handles.cpu.gte.state.get()).toEqual({
      input: "4",
      feedback: { status: "none" },
    });
    // A move the reader makes through the records ends nothing.
    inputs.handles.cpu.gte.edit("4e");
    p.store.query.navigateWindow({ page: 3 });
    expect(inputs.handles.cpu.gte.state.get().input).toBe("4e");
    stop();
    // Released: a later move leaves the records alone.
    navigation.navigate(new URLSearchParams("cpu__gte=4&page=1&size=50"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(inputs.handles.cpu.gte.state.get().input).toBe("4e");
    release();
  });

  it("ends every typing session at once, keeping what each input reads", () => {
    const { navigation, writes } = createRecordingNavigation();
    const p = createProvider(navigation);
    const release = p.observe();
    const inputs = createFilterInputs({ provider: p });
    const stop = inputs.observe();
    const from = inputs.handles.cpu.gte;
    from.edit("4");
    from.edit("4e");
    expect(from.state.get().input).toBe("4e");
    writes.length = 0;
    inputs.endSessions();
    // Ending the session drops nothing typed, and writes nothing.
    expect(from.state.get().input).toBe("4e");
    expect(writes).toEqual([]);
    // The next change is a step of its own.
    from.edit("8");
    expect(writes.map(([, mode]) => mode)).toEqual(["push"]);
    stop();
    release();
  });

  it("adopts nothing for a publication that moved no predicate", () => {
    const p = createProvider();
    const inputs = createFilterInputs({ provider: p });
    inputs.observe();
    inputs.handles.cpu.gte.edit("4");
    const seen = vi.fn();
    inputs.handles.cpu.gte.state.subscribe(seen);
    // Rows arriving, a sort, a page: the filter records stay as they are.
    p.store.query.setSort([{ field: "cpu", direction: "desc" }]);
    p.store.query.navigateWindow({ page: 2 });
    expect(seen).not.toHaveBeenCalled();
    expect(inputs.handles.cpu.gte.state.get().feedback).toEqual({
      status: "applied",
    });
  });

  it("clears a predicate on the query and answers with no refusal", () => {
    const p = createProvider();
    const inputs = createFilterInputs({ provider: p });
    inputs.handles.owner.isSet.set([true]);
    expect(p.store.query.state.get().slice.filter).toHaveLength(1);
    expect(inputs.handles.owner.isSet.clear()).toEqual([]);
    expect(p.store.query.state.get().slice.filter).toEqual([]);
    expect(inputs.handles.owner.isSet.applied.get()).toEqual({ kind: "empty" });
  });
});

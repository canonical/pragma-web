import { describe, expect, it, vi } from "vitest";
import { readId } from "../../../testing/index.js";
import { type Collection, createCollection } from "../collection/index.js";
import { DEFAULT_WINDOW, type Slice, type SortTerm } from "../query/index.js";
import type { SourceDelivery } from "../result/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { ROOT_NUMERIC_COLLATION } from "./constants.js";
import createArraySource from "./createArraySource.js";
import type { SourceActionRunner, SourceRequest } from "./types.js";

const emptySlice: Slice = { filter: [], search: null, sort: [], group: [] };

const buildRequest = (
  overrides: Partial<SourceRequest> = {},
): SourceRequest => ({
  requestId: "i1:r1",
  slice: emptySlice,
  window: { ...DEFAULT_WINDOW, size: 2 },
  facets: [],
  refresh: false,
  ...overrides,
});

const buildExact = (value: number) => ({ kind: "exact", value });

const rows = [
  { id: "a", name: "Alpha", cpu: 4 },
  { id: "b", name: "beta", cpu: 12 },
  { id: "c", name: "Gamma", cpu: 8 },
];

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "id", kind: "text" },
    { field: "name", kind: "text" },
    { field: "cpu", kind: "number" },
  ],
});

const createSource = () =>
  createArraySource({
    rows,
    collection,
    searchFields: ["name"],
  });

const createDeliverySpy = () => vi.fn<(delivery: SourceDelivery) => void>();

/** The nth delivery, or a failure rather than a silently skipped assertion. */
const readDeliveredAt = (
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

const readIds = (delivered: SourceDelivery) => {
  if (delivered.status === "forbidden") {
    throw new Error("the local source forbids nothing");
  }
  return delivered.status === "succeeded"
    ? delivered.page.rows.map((row) => (row as { id: string }).id)
    : [delivered.failure.reason];
};

describe("createArraySource", () => {
  it("declares complete input, and each field's own operators", () => {
    expect({ ...createSource().capabilities }).toEqual({
      // Complete local input executes every operator each kind accepts.
      filter: {
        id: [
          "is",
          "isNot",
          "contains",
          "notContains",
          "startsWith",
          "endsWith",
        ],
        name: [
          "is",
          "isNot",
          "contains",
          "notContains",
          "startsWith",
          "endsWith",
        ],
        cpu: ["gte", "lte"],
      },
      search: { fields: ["name"] },
      sort: {
        fields: ["id", "name", "cpu"],
        terms: null,
        default: [],
        tiebreak: "opaque",
        empties: {},
        collation: ROOT_NUMERIC_COLLATION,
      },
      group: { fields: [], levels: 0, summaries: "none", collapse: false },
      counts: { pageable: "exact", matched: "exact" },
      pagination: { kind: "offset" },
      selection: { scope: "explicit" },
      actions: {},
      // A facet for every field that is not text.
      facets: ["cpu"],
    });
  });

  it("declares a default ordering with each field once", () => {
    expect(
      createArraySource({
        rows,
        collection,
        defaultSort: [
          { field: "cpu", direction: "desc" },
          { field: "cpu", direction: "asc" },
        ],
      }).capabilities.sort.default,
    ).toEqual([{ field: "cpu", direction: "desc" }]);
  });

  it("refuses a default ordering naming a field the schema does not define", () => {
    // Read widely, as from JavaScript: a narrowed collection would not
    // compile the misspelt term this refuses.
    const unchecked: Collection<readonly SchemaFieldDefinition[]> = collection;
    expect(() =>
      createArraySource({
        rows,
        collection: unchecked,
        defaultSort: [{ field: "zone", direction: "asc" }],
      }),
    ).toThrow('the default ordering names "zone", which is not sortable');
  });

  it("runs its declared default when a query states no term of its own", () => {
    const live = createArraySource({
      rows,
      collection,
      defaultSort: [{ field: "cpu", direction: "desc" }],
    });
    const deliver = createDeliverySpy();
    live.execute(
      buildRequest({ window: { ...DEFAULT_WINDOW, size: 3 } }),
      deliver,
    );
    expect(readIds(readDeliveredAt(deliver, 0))).toEqual(["b", "c", "a"]);
  });

  it("collates text at the root locale, numerically, unless told otherwise", () => {
    const numbered = [
      { id: "n10", name: "node10" },
      { id: "n2", name: "node2" },
    ];
    const live = createArraySource({ rows: numbered, collection });
    const deliver = createDeliverySpy();
    live.execute(
      buildRequest({
        slice: { ...emptySlice, sort: [{ field: "name", direction: "asc" }] },
      }),
      deliver,
    );
    expect(readIds(readDeliveredAt(deliver, 0))).toEqual(["n2", "n10"]);

    const byCodePoint = createArraySource({
      rows: numbered,
      collection,
      collation: null,
    });
    const other = createDeliverySpy();
    byCodePoint.execute(
      buildRequest({
        slice: { ...emptySlice, sort: [{ field: "name", direction: "asc" }] },
      }),
      other,
    );
    expect(readIds(readDeliveredAt(other, 0))).toEqual(["n10", "n2"]);
  });

  it("places a field's empties first in both directions when told to", () => {
    const withBlank = [...rows, { id: "d", name: "delta" }];
    const live = createArraySource({
      rows: withBlank,
      collection,
      empties: { cpu: "first" },
    });
    expect(live.capabilities.sort.empties).toEqual({ cpu: "first" });
    for (const direction of ["asc", "desc"] as const) {
      const deliver = createDeliverySpy();
      live.execute(
        buildRequest({
          slice: { ...emptySlice, sort: [{ field: "cpu", direction }] },
        }),
        deliver,
      );
      expect(readIds(readDeliveredAt(deliver, 0)).at(0)).toBe("d");
    }
  });

  it("refuses a placement for a field the schema does not define", () => {
    expect(() =>
      createArraySource({ rows, collection, empties: { zone: "first" } }),
    ).toThrow('empty values of "zone" are placed, which is not sortable');
  });

  it("declares no search when no field is searchable", () => {
    expect(
      createArraySource({ rows, collection }).capabilities.search,
    ).toBeNull();
  });

  it("freezes its declaration against the caller's arrays", () => {
    const defaultSort: SortTerm<"id" | "cpu">[] = [
      { field: "id", direction: "asc" },
    ];
    const searchFields = ["name"];
    const { capabilities } = createArraySource({
      rows,
      collection,
      defaultSort,
      searchFields,
    });
    defaultSort.push({ field: "cpu", direction: "asc" });
    searchFields.push("cpu");
    expect(capabilities.sort.default).toEqual([
      { field: "id", direction: "asc" },
    ]);
    expect(capabilities.search).toEqual({ fields: ["name"] });
    expect(Object.isFrozen(capabilities)).toBe(true);
    expect(Object.isFrozen(capabilities.sort.fields)).toBe(true);
  });

  it("delivers the requested window synchronously with both counts", () => {
    const deliver = createDeliverySpy();
    createSource().execute(buildRequest(), deliver);
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(readDeliveredAt(deliver, 0)).toEqual({
      status: "succeeded",
      page: {
        rows: [rows.at(0), rows.at(1)],
        groups: null,
        counts: { pageable: buildExact(3), matched: buildExact(3) },
        facets: {},
        more: null,
        cursors: null,
      },
    });
  });

  it("computes the facets a request asks for over the whole matching set", () => {
    const deliver = createDeliverySpy();
    const executing = createSource();
    executing.execute(buildRequest(), deliver);
    // The same query asking for a facet as well is computed again.
    executing.execute(buildRequest({ facets: ["cpu"] }), deliver);
    const answered = readDeliveredAt(deliver, 1);
    if (answered.status !== "succeeded") {
      throw new Error("expected a page");
    }
    const { facets = {} } = answered.page;
    expect(Object.keys(facets)).toEqual(["cpu"]);
    expect(facets["cpu"]).toMatchObject({ kind: "range" });
  });

  it("fails a request for a facet it does not declare", () => {
    expect(() =>
      createSource().execute(
        buildRequest({ facets: ["name"] }),
        createDeliverySpy(),
      ),
    ).toThrow('this source declares no facet for "name"');
  });

  it("counts the matched set, not the loaded page, and the whole input", () => {
    const deliver = createDeliverySpy();
    createSource().execute(
      buildRequest({
        slice: { ...emptySlice, search: "a" },
        window: { ...DEFAULT_WINDOW, size: 1 },
      }),
      deliver,
    );
    expect(readDeliveredAt(deliver, 0)).toMatchObject({
      page: {
        rows: [rows.at(0)],
        counts: { pageable: buildExact(3), matched: buildExact(3) },
      },
    });
  });

  it("counts the filtered set exactly", () => {
    const deliver = createDeliverySpy();
    createSource().execute(
      buildRequest({
        slice: {
          ...emptySlice,
          filter: [{ field: "cpu", operator: "gte", operands: [8] }],
        },
      }),
      deliver,
    );
    expect(readDeliveredAt(deliver, 0)).toMatchObject({
      page: {
        counts: { pageable: buildExact(2), matched: buildExact(2) },
      },
    });
  });

  it("windows past the end of the result as an empty page", () => {
    const deliver = createDeliverySpy();
    createSource().execute(
      buildRequest({ window: { ...DEFAULT_WINDOW, page: 3, size: 2 } }),
      deliver,
    );
    expect(readDeliveredAt(deliver, 0)).toMatchObject({ page: { rows: [] } });
  });

  it("reuses one query's matched set across window changes", () => {
    // Each row reports the reads of its ordered field through a getter.
    let reads = 0;
    const counted = rows.map((row) =>
      Object.defineProperty({ ...row }, "cpu", {
        enumerable: true,
        get: () => {
          reads += 1;
          return row.cpu;
        },
      }),
    );
    const live = createArraySource({ rows: counted, collection });
    const query: Slice = {
      ...emptySlice,
      sort: [{ field: "cpu", direction: "asc" }],
    };
    live.execute(buildRequest({ slice: query }), createDeliverySpy());
    const afterFirst = reads;
    expect(afterFirst).toBeGreaterThan(0);

    const second = createDeliverySpy();
    live.execute(
      buildRequest({
        requestId: "i1:r2",
        slice: query,
        window: { ...DEFAULT_WINDOW, page: 2, size: 2 },
      }),
      second,
    );
    expect(reads).toBe(afterFirst);
    expect(readIds(readDeliveredAt(second, 0))).toEqual(["b"]);
  });

  it("re-executes a query the records changed under", () => {
    const live = createSource();
    const deliver = createDeliverySpy();
    const query: Slice = {
      ...emptySlice,
      sort: [{ field: "cpu", direction: "asc" }],
    };
    live.execute(buildRequest({ slice: query }), deliver);
    expect(readIds(readDeliveredAt(deliver, 0))).toEqual(["a", "c"]);
    live.setRows([...rows, { id: "d", name: "delta", cpu: 1 }]);
    expect(readIds(readDeliveredAt(deliver, 1))).toEqual(["d", "a"]);
  });

  it("re-executes every live request when the records change", () => {
    const live = createSource();
    const first = createDeliverySpy();
    const second = createDeliverySpy();
    live.execute(buildRequest(), first);
    live.execute(
      buildRequest({
        requestId: "i1:r2",
        slice: { ...emptySlice, sort: [{ field: "cpu", direction: "desc" }] },
      }),
      second,
    );
    live.setRows([...rows, { id: "d", name: "delta", cpu: 1 }]);
    expect(first).toHaveBeenCalledTimes(2);
    expect(readIds(readDeliveredAt(first, 1))).toEqual(["a", "b"]);
    expect(readIds(readDeliveredAt(second, 1))).toEqual(["b", "c"]);
  });

  it("computes the facets again over the records that replace its own", () => {
    const live = createSource();
    const deliver = createDeliverySpy();
    live.execute(buildRequest({ facets: ["cpu"] }), deliver);
    /** The facets of the nth delivery. */
    const readFacetsAt = (index: number) => {
      const delivered = readDeliveredAt(deliver, index);
      return delivered.status === "succeeded" ? delivered.page.facets : null;
    };
    expect(readFacetsAt(0)).toEqual({
      cpu: { kind: "range", min: 4, max: 12 },
    });
    live.setRows([...rows, { id: "d", name: "delta", cpu: 40 }]);
    expect(readFacetsAt(1)).toEqual({
      cpu: { kind: "range", min: 4, max: 40 },
    });
  });

  it("stops delivering to a released request", () => {
    const live = createSource();
    const deliver = createDeliverySpy();
    const release = live.execute(buildRequest(), deliver);
    release();
    live.setRows([]);
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it("keeps the other requests attached when one is released", () => {
    const live = createSource();
    const kept = createDeliverySpy();
    const dropped = createDeliverySpy();
    live.execute(buildRequest(), kept);
    live.execute(buildRequest({ requestId: "i1:r2" }), dropped)();
    live.setRows([]);
    expect(kept).toHaveBeenCalledTimes(2);
    expect(dropped).toHaveBeenCalledTimes(1);
  });

  it("copies the records, so a caller's later mutation cannot leak in", () => {
    const mutable = [{ id: "a" }];
    const live = createArraySource({ rows: mutable, collection });
    mutable.push({ id: "b" });
    const deliver = createDeliverySpy();
    live.execute(buildRequest(), deliver);
    expect(readIds(readDeliveredAt(deliver, 0))).toEqual(["a"]);
  });

  it("copies the replacement records too", () => {
    const live = createSource();
    const replacement = [{ id: "z", name: "Zeta", cpu: 1 }];
    live.setRows(replacement);
    // The push is only observable through a delivery made after it.
    replacement.push({ id: "y", name: "Upsilon", cpu: 2 });
    const later = createDeliverySpy();
    live.execute(buildRequest({ requestId: "i1:r9" }), later);
    expect(readIds(readDeliveredAt(later, 0))).toEqual(["z"]);
  });

  it("carries the application's row operations", async () => {
    const runAction = vi.fn<SourceActionRunner>().mockResolvedValue([]);
    const live = createArraySource({
      rows,
      collection,
      actions: { stop: { targets: "explicit", limit: null } },
      runAction,
    });
    expect(live.capabilities.actions["stop"]).toEqual({
      targets: "explicit",
      limit: null,
    });
    await live.runAction?.({
      action: "stop",
      targets: { kind: "explicit", ids: ["a"] },
      payload: null,
    });
    expect(runAction).toHaveBeenCalledWith({
      action: "stop",
      targets: { kind: "explicit", ids: ["a"] },
      payload: null,
    });
  });

  it("has no row operations unless the application supplies them", () => {
    expect("runAction" in createSource()).toBe(false);
  });
});

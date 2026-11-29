import { describe, expect, it } from "vitest";
import { declare, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createMemoryNavigation } from "../navigation/index.js";
import type { DataViewsSnapshot } from "../snapshot/index.js";
import readStartingPoint from "./readStartingPoint.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "cores", kind: "number", min: 0 },
  ],
});

const capabilities = declare({ filter: { status: ["isAny"] } });

describe("readStartingPoint", () => {
  it("stands on the location's query and view when it carries one, keeping the snapshot's query to reset to", () => {
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation({
        params: "view=v1&status=failed&cores__gte=2",
      }),
      snapshot: { query: "view=v2&status=running", presentation: {} },
      keepsViews: true,
    });
    expect(point.initial?.slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    expect(point.start?.slice.filter.at(0)?.operands).toEqual(["running"]);
    expect(point.view).toBe("v1");
    // The location's refusals, the query it stands on being the location's.
    expect(point.issues.map(({ parameter }) => parameter)).toEqual([
      "cores__gte",
    ]);
    // Drawn under another view than the one the provider stands on: none.
    expect(point.restored).toBeUndefined();
  });

  it("takes the snapshot's view when the location carries no query, and reads nothing without either", () => {
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation({ params: "tab=inventory" }),
      snapshot: { query: "view=v2&cores__gte=2", presentation: {} },
      keepsViews: true,
    });
    expect(point.initial).toBeUndefined();
    expect(point.view).toBe("v2");
    expect(point.issues.map(({ parameter }) => parameter)).toEqual([
      "cores__gte",
    ]);
    expect(
      readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation(),
        snapshot: undefined,
        keepsViews: false,
      }),
    ).toEqual({
      start: undefined,
      initial: undefined,
      issues: [],
      withheld: [],
      view: null,
      restored: undefined,
    });
  });

  it("restores an arrangement under a view only where the provider stands on it and keeps views", () => {
    const restore = (params: string, keepsViews: boolean) =>
      readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation({ params }),
        snapshot: {
          query: "view=v1&status=failed",
          presentation: { "table.t.hidden": ["cores"] },
        },
        keepsViews,
      }).restored;
    expect(restore("", true)).toEqual({
      view: "v1",
      presentation: { "table.t.hidden": ["cores"] },
    });
    expect(restore("view=v1&status=failed", true)?.view).toBe("v1");
    expect(restore("status=failed", true)).toBeUndefined();
    expect(restore("view=v2", true)).toBeUndefined();
    expect(restore("", false)).toBeUndefined();
  });

  it("reads the arrangement a location carries as the linked one, beside the snapshot's own", () => {
    const read = (
      params: string,
      keepsViews = false,
      snapshot?: DataViewsSnapshot,
    ) =>
      readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation({ params }),
        snapshot,
        keepsViews,
      });
    // A link spelled where no script keeps the arrangement: the order whole,
    // with its hidden columns, asking the source for nothing.
    expect(
      read("table.t.order=cores&table.t.order=status&table.t.hidden=status")
        .linked,
    ).toEqual({
      view: null,
      presentation: {
        "table.t.order": ["cores", "status"],
        "table.t.hidden": ["status"],
      },
    });
    expect(read("table.t.hidden=cores").linked).toEqual({
      view: null,
      presentation: { "table.t.hidden": ["cores"] },
    });
    // The snapshot's arrangement stays its own; the link names the view the
    // provider stands on, where it keeps views.
    const withSnapshot = read(
      "view=v1&status=failed&table.t.hidden=cores",
      true,
      {
        query: "view=v1",
        presentation: { "table.t.width.cores": 80 },
      },
    );
    expect(withSnapshot.restored).toEqual({
      view: "v1",
      presentation: { "table.t.width.cores": 80 },
    });
    expect(withSnapshot.linked).toEqual({
      view: "v1",
      presentation: { "table.t.hidden": ["cores"] },
    });
    expect(read("view=v1&table.t.hidden=cores").linked?.view).toBeNull();
    expect(read("status=failed").linked).toBeUndefined();
  });

  it("reads a snapshot query that is not text as no query", () => {
    const snapshot: DataViewsSnapshot = JSON.parse(
      '{"query":[1],"presentation":{}}',
    );
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation(),
      snapshot,
      keepsViews: false,
    });
    expect(point.start?.slice.filter).toEqual([]);
    expect(point.issues).toEqual([]);
  });

  it("takes an arrangement only when it is a keyed record", () => {
    const readArrangement = (presentation: unknown) => {
      // A snapshot as JSON hands it over: shaped by nobody.
      const snapshot: DataViewsSnapshot = JSON.parse(
        JSON.stringify({ query: "", presentation }),
      );
      return readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation(),
        snapshot,
        keepsViews: false,
      }).restored?.presentation;
    };
    expect(readArrangement({ "table.t.hidden": ["cores"] })).toEqual({
      "table.t.hidden": ["cores"],
    });
    expect(readArrangement(null)).toEqual({});
    expect(readArrangement(["cores"])).toEqual({});
    expect(readArrangement("cores")).toEqual({});
  });

  it("reads a record carrying neither a query nor an arrangement as empty ones", () => {
    const snapshot: DataViewsSnapshot = JSON.parse("{}");
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation(),
      snapshot,
      keepsViews: false,
    });
    expect(point.start?.slice.filter).toEqual([]);
    expect(point.restored).toEqual({ view: null, presentation: {} });
  });
});

import { describe, expect, it } from "vitest";
import { declare, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createMemoryNavigation } from "../navigation/index.js";
import type { InitialState } from "../store/index.js";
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
  it("stands on the location's query and view when it carries one, keeping the initial state's query to reset to", () => {
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation({
        params: "view=v1&status=failed&cores__gte=2",
      }),
      initialState: { query: "view=v2&status=running" },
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
  });

  it("takes the initial state's view when the location carries no query, and reads nothing without either", () => {
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation({ params: "tab=inventory" }),
      initialState: { query: "view=v2&cores__gte=2" },
      keepsViews: true,
    });
    expect(point.initial).toBeUndefined();
    expect(point.view).toBe("v2");
    expect(point.startView).toBe("v2");
    expect(point.issues.map(({ parameter }) => parameter)).toEqual([
      "cores__gte",
    ]);
    expect(
      readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation(),
        initialState: undefined,
        keepsViews: false,
      }),
    ).toEqual({
      start: undefined,
      hasInitialQuery: false,
      initial: undefined,
      issues: [],
      withheld: [],
      view: null,
      startView: null,
      linked: undefined,
      preferences: {},
    });
  });

  it("reads the arrangement a location carries as the linked one", () => {
    const read = (params: string, keepsViews = false) =>
      readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation({ params }),
        initialState: undefined,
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
    // The link names the view the provider stands on, where it keeps views.
    expect(
      read("view=v1&status=failed&table.t.hidden=cores", true).linked,
    ).toEqual({
      view: "v1",
      presentation: { "table.t.hidden": ["cores"] },
    });
    expect(read("view=v1&table.t.hidden=cores").linked?.view).toBeNull();
    expect(read("status=failed").linked).toBeUndefined();
  });

  it.each([
    ['{"query":[1]}', "a query that is not text"],
    ['{"query":null}', "a null query"],
    ["{}", "no query"],
  ])("reads %s, %s, as the empty query", (text) => {
    // An initial state as JSON hands it over: shaped by nobody.
    const initialState: InitialState = JSON.parse(text);
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation(),
      initialState,
      keepsViews: false,
    });
    expect(point.start?.slice.filter).toEqual([]);
    expect(point.issues).toEqual([]);
  });

  it.each(["null", "[]", '"status=failed"'])(
    "reads %s, not an object, as no initial state",
    (text) => {
      const initialState: InitialState = JSON.parse(text);
      expect(
        readStartingPoint({
          collection: machines,
          capabilities,
          navigation: createMemoryNavigation(),
          initialState,
          keepsViews: false,
        }).start,
      ).toBeUndefined();
    },
  );

  it.each([
    ['{"preferences":{"table.t.hidden":["cores"]}}', ["cores"]],
    ['{"preferences":null}', undefined],
    ['{"preferences":["table.t.hidden"]}', undefined],
    ['{"preferences":"table.t.hidden"}', undefined],
    ["null", undefined],
  ])(
    "reads the preferences of %s, a record of them or none",
    (text, hidden) => {
      const initialState: InitialState = JSON.parse(text);
      const { preferences } = readStartingPoint({
        collection: machines,
        capabilities,
        navigation: createMemoryNavigation(),
        initialState,
        keepsViews: false,
      });
      expect(preferences["table.t.hidden"]).toEqual(hidden);
    },
  );

  it("reads nothing of an initial state but its query and preferences", () => {
    const initialState: InitialState = JSON.parse(
      '{"query":"status=failed","presentation":{"table.t.hidden":["cores"]}}',
    );
    const point = readStartingPoint({
      collection: machines,
      capabilities,
      navigation: createMemoryNavigation(),
      initialState,
      keepsViews: false,
    });
    expect(point.start?.slice.filter.at(0)?.operands).toEqual(["failed"]);
    expect(point.linked).toBeUndefined();
    expect(point.preferences).toEqual({});
  });
});

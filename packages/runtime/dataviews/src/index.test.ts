import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as dataviews from "./index.js";
import * as bindings from "./lib/bindings/index.js";
import * as focus from "./lib/focus/index.js";
import * as indexeddb from "./lib/indexeddb/index.js";
import * as virtualization from "./lib/virtualization/index.js";

const EMPTY_SLICE = dataviews.EMPTY_SLICE;

/** The package manifest, whose `exports` map names every entry point. */
const readManifest = (): { readonly exports: Record<string, unknown> } =>
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

describe("public surface", () => {
  it("exports exactly the application's runtime API from the root", () => {
    expect(Object.keys(dataviews).sort()).toEqual([
      "DEFAULT_WINDOW",
      "EMPTY_SLICE",
      "createActionRunner",
      "createArraySource",
      "createCollection",
      "createDataViewsProvider",
      "createLoadedSource",
      "createMemoryNavigation",
      "createPage",
      "createQuerySource",
      "createRelaySource",
      "createRequestNavigation",
      "createSavedViews",
      "createWindowNavigation",
      "declareCapabilities",
      "decodeQuery",
      "encodeQuery",
      "readSlice",
      "spellQueryKey",
    ]);
  });

  it("wires the barrel to working functions", () => {
    const ids = dataviews.createCollection({
      identify: (row: { readonly id: string }) => row.id,
      fields: [{ field: "id", kind: "text" }],
    });
    expect(ids.schema.fieldNames).toEqual(["id"]);
    const source = dataviews.createArraySource({
      rows: [{ id: "a" }],
      collection: ids,
    });
    expect(dataviews.declareCapabilities(ids, {}).sort.terms).toBe(0);
    expect(dataviews.readSlice(ids, EMPTY_SLICE).filters).toEqual({});
    expect(dataviews.createPage({ rows: [] }).counts.matched).toEqual({
      kind: "unknown",
    });
    const provider = dataviews.createDataViewsProvider({
      collection: ids,
      source,
    });
    expect(
      provider.store.query.listRefusals({
        slice: EMPTY_SLICE,
        window: dataviews.DEFAULT_WINDOW,
      }),
    ).toEqual([]);
    // The array source holds its rows, so the first page is there as soon as
    // the provider is built, and stands once something observes.
    expect(provider.store.result.state.get().rows.ids).toEqual(["a"]);
    const release = provider.observe();
    expect(provider.store.result.state.get().rows.ids).toEqual(["a"]);
    release();
  });

  it("wires the wire grammar and the location loop through the barrel", () => {
    const machines = dataviews.createCollection({
      identify: (row: { readonly id: string }) => row.id,
      fields: [{ field: "status", kind: "choices", options: ["failed"] }],
    });
    const { schema } = machines;
    const navigation = dataviews.createMemoryNavigation({
      params: "status=failed",
    });
    const provider = dataviews.createDataViewsProvider({
      collection: machines,
      source: dataviews.createArraySource({ rows: [], collection: machines }),
      navigation,
    });
    const release = provider.observe();
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    expect(navigation.read().toString()).toBe("status=failed&page=1&size=50");
    expect(provider.store.query.state.get().refused).toEqual([]);
    release();

    expect(
      dataviews
        .encodeQuery({
          schema,
          slice: provider.store.query.state.get().slice,
          window: { ...dataviews.DEFAULT_WINDOW, page: 2, size: 10 },
        })
        .toString(),
    ).toBe("status=failed&page=2&size=10");
    expect(
      dataviews.decodeQuery({
        schema,
        params: new URLSearchParams("status=failed&page=3"),
      }).window,
    ).toEqual({ ...dataviews.DEFAULT_WINDOW, page: 3 });
  });

  it("names every entry point in the manifest, and no other", () => {
    expect(Object.keys(readManifest().exports).sort()).toEqual([
      ".",
      "./bindings",
      "./focus",
      "./indexeddb",
      "./testing",
      "./virtualization",
    ]);
    for (const entry of ["bindings", "focus", "indexeddb", "virtualization"]) {
      expect(readManifest().exports[`./${entry}`]).toEqual({
        types: `./dist/types/lib/${entry}/index.d.ts`,
        import: `./dist/esm/lib/${entry}/index.js`,
      });
    }
    expect(readManifest().exports["./testing"]).toEqual({
      types: "./dist/types/testing/public/index.d.ts",
      import: "./dist/esm/testing/public/index.js",
    });
  });

  it("hands framework bindings their shared machinery from ./bindings", () => {
    expect(Object.keys(bindings).sort()).toEqual([
      "DISPLAY_STATUS_PHASES",
      "ENTRY_ID",
      "QUERY_KEYS",
      "applyQueryCommand",
      "areDisplayStatusesEqual",
      "areFieldFacetsEqual",
      "areListsEqual",
      "areSizingsEqual",
      "assertColumnsOver",
      "assertInvariant",
      "buildColumnTemplate",
      "canonicalizeSlice",
      "createAnnouncer",
      "createColumnControls",
      "createColumnLayout",
      "createColumnResize",
      "createFilterInputs",
      "createFilters",
      "createGridInteraction",
      "createMemoryPresentation",
      "createOutcome",
      "createQueryBar",
      "createQuickFilters",
      "createRowScopes",
      "createSortControls",
      "createSortPanel",
      "cycleSortTerm",
      "declareColumns",
      "describeStatus",
      "describeViewStatus",
      "foldText",
      "hasDestinations",
      "hideColumn",
      "isDataViewsProvider",
      "isNarrowingIssue",
      "isPlainClick",
      "listChipClauses",
      "listConjuncts",
      "listDisplayEntries",
      "listFacetOptions",
      "listHiddenFields",
      "listOfferedOperators",
      "moveColumn",
      "placeSortTerm",
      "readAnswerCount",
      "readApplicability",
      "readCondition",
      "readEntryFormat",
      "readKeyPress",
      "readPageSelection",
      "readPagination",
      "readProviderHost",
      "readRowName",
      "readSizingBounds",
      "reduceFilterWalk",
      "resolveColumnArrangement",
      "resolveColumns",
      "resolveDisplayStatus",
      "resolveEffectiveOrdering",
      "resolveLabels",
      "resolveMessages",
      "resolvePagination",
      "resolveTableGeometry",
      "showColumn",
      "speakClause",
      "spellColumnArrangement",
      "spellCommandHref",
      "spellFieldValue",
      "spellTableId",
      "spellWireKey",
      "spellWireValues",
      "suggestOptions",
      "watchDestinations",
    ]);
    for (const name of Object.keys(bindings)) {
      expect(dataviews).not.toHaveProperty(name);
    }
    expect(bindings.isDataViewsProvider(undefined)).toBe(false);
    expect(bindings.resolveMessages({ search: "Find" }).search).toBe("Find");
    expect(
      bindings.buildColumnTemplate(
        [{ id: "a", sizing: { kind: "fixed", px: 8 } }],
        null,
      ),
    ).toBe("8px");
    expect(
      bindings.areSizingsEqual(
        { kind: "fixed", px: 8 },
        { kind: "fixed", px: 8 },
      ),
    ).toBe(true);
    expect(
      bindings.listDisplayEntries({ rowIds: ["a"], status: null }),
    ).toEqual([
      { kind: "record", id: "record:a", index: 2, parent: null, rowId: "a" },
    ]);
  });

  it("keeps saved-view storage out of the root, behind ./indexeddb", () => {
    expect(dataviews).not.toHaveProperty("createIndexedDBViewStore");
    expect(Object.keys(indexeddb)).toEqual(["createIndexedDBViewStore"]);
  });

  it("keeps what reads the DOM out of the rest, behind ./focus", () => {
    expect(Object.keys(focus).sort()).toEqual([
      "moveFocus",
      "watchFocus",
      "watchTabStops",
    ]);
    for (const name of Object.keys(focus)) {
      expect(dataviews).not.toHaveProperty(name);
      expect(bindings).not.toHaveProperty(name);
    }
  });

  it("keeps the virtual range out of the root, behind ./virtualization", () => {
    expect(dataviews).not.toHaveProperty("createVirtualRange");
    expect(Object.keys(virtualization)).toEqual(["createVirtualRange"]);
  });
});

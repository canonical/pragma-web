/**
 * The definitions query contract: the one variables builder that the
 * server prepare step, the prefetch seam, and the explorer's hook all
 * share — `/definitions` (no term) and `/definitions/:term` are the SAME
 * operation, switched by `$hasTerm`, so the builder's exact output is the
 * fulfilment key for every SSR-warmed render.
 */

import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "#testing";
import {
  definitionsExplorerQueryNode,
  definitionsExplorerVariables,
  readTermParam,
  warmDefinitions,
} from "./definitionsQuery.js";

describe("readTermParam", () => {
  it("returns undefined for the term-less explorer ({} params)", () => {
    expect(readTermParam({})).toBeUndefined();
  });

  it("returns the decoded term string", () => {
    expect(readTermParam({ term: "ds:UIBlock" })).toBe("ds:UIBlock");
  });

  it("asserts the shape: a present-but-malformed term throws", () => {
    expect(() => readTermParam({ term: 42 })).toThrow(/non-empty string/);
    expect(() => readTermParam({ term: "" })).toThrow(/non-empty string/);
  });
});

describe("definitionsExplorerVariables", () => {
  it("maps a term to { uri: term, hasTerm: true }", () => {
    expect(definitionsExplorerVariables("ds:UIBlock")).toEqual({
      uri: "ds:UIBlock",
      hasTerm: true,
    });
  });

  it("maps no term to the degenerate { uri: '', hasTerm: false }", () => {
    expect(definitionsExplorerVariables(undefined)).toEqual({
      uri: "",
      hasTerm: false,
    });
  });
});

describe("warmDefinitions", () => {
  it("fetches the compiled operation", () => {
    expect(definitionsExplorerQueryNode.params.text).toContain(
      "query DefinitionsExplorerQuery",
    );
  });

  it("derives variables from route params through the one builder", async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ data: {} }));
    const environment = createTestEnvironment({ fetchFn });
    const navigation = {
      context: { environment },
      signal: new AbortController().signal,
    };

    await warmDefinitions({ term: "ds:UIBlock" }, {}, navigation).catch(
      () => {},
    );
    await warmDefinitions({}, {}, navigation).catch(() => {});

    expect(fetchFn.mock.calls.map((call) => (call as unknown[])[1])).toEqual([
      definitionsExplorerVariables("ds:UIBlock"),
      definitionsExplorerVariables(undefined),
    ]);
  });
});

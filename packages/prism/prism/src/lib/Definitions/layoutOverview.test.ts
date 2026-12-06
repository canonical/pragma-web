import { describe, expect, it } from "vitest";
import { COLUMN_WIDTH, ROW_HEIGHT } from "./constants.js";
import layoutOverview from "./layoutOverview.js";
import readDepths from "./readDepths.js";
import type { Ontologies } from "./types.js";

const entry = (uri: string, superclass?: string) => ({
  uri,
  _meta: { curie: uri, title: uri.toUpperCase() },
  isAbstract: false,
  superclass: superclass ? { uri: superclass } : null,
});

const ontologies = [
  {
    prefix: "a",
    namespace: "a:",
    label: null,
    classes: [entry("a"), entry("b", "a"), entry("c", "a")],
    properties: [],
  },
  {
    prefix: "z",
    namespace: "z:",
    label: null,
    classes: [entry("z", "b"), entry("a")],
    properties: [],
  },
] as unknown as Ontologies;

describe("layoutOverview", () => {
  it("gives each ontology its own columns and each class a row by its depth", () => {
    const { nodes } = layoutOverview(ontologies);

    expect(nodes).toEqual([
      { id: "a", label: "A", x: 0, y: 0 },
      { id: "b", label: "B", x: 0, y: ROW_HEIGHT },
      { id: "c", label: "C", x: COLUMN_WIDTH, y: ROW_HEIGHT },
      { id: "z", label: "Z", x: 3 * COLUMN_WIDTH, y: 0 },
    ]);
  });

  it("joins each class to its superclass, across ontologies, once", () => {
    const { edges } = layoutOverview(ontologies);

    expect(edges).toEqual([
      { id: "a b", source: "a", target: "b" },
      { id: "a c", source: "a", target: "c" },
      { id: "b z", source: "b", target: "z" },
    ]);
  });
});

describe("readDepths", () => {
  it("stops a cycle of superclasses", () => {
    const depths = readDepths([entry("x", "y"), entry("y", "x")]);

    expect(depths.get("x")).toBe(2);
  });
});

import { describe, expect, it } from "vitest";
import { COLUMN_WIDTH, ROW_HEIGHT } from "./constants.js";
import layoutOverview from "./layoutOverview.js";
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
      { id: "a", label: "A", term: "a", x: 0, y: 0 },
      { id: "b", label: "B", term: "b", x: 0, y: ROW_HEIGHT },
      { id: "c", label: "C", term: "c", x: COLUMN_WIDTH, y: ROW_HEIGHT },
      { id: "z", label: "Z", term: "z", x: 3 * COLUMN_WIDTH, y: 0 },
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

  it("places every class of a cycle of superclasses, the least IRI on top", () => {
    const { nodes } = layoutOverview([
      {
        prefix: "x",
        namespace: "x:",
        label: null,
        classes: [entry("y", "x"), entry("x", "y")],
        properties: [],
      },
    ] as unknown as Ontologies);

    expect(nodes.map(({ id, y }) => [id, y])).toEqual([
      ["x", 0],
      ["y", ROW_HEIGHT],
    ]);
  });
});

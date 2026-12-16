import { describe, expect, it } from "vitest";
import buildClassTree from "./buildClassTree.js";

const entry = (uri: string, superclass?: string) => ({
  uri,
  superclass: superclass ? { uri: superclass } : null,
});

const uris = (entries: readonly { readonly uri: string }[] | undefined) =>
  (entries ?? []).map(({ uri }) => uri);

describe("buildClassTree", () => {
  it("hangs each class under its superclass, in their order", () => {
    const tree = buildClassTree([
      entry("block"),
      entry("component", "block"),
      entry("subcomponent", "block"),
      entry("orphan", "elsewhere"),
    ]);

    expect(uris(tree.roots)).toEqual(["block", "orphan"]);
    expect(uris(tree.childrenOf.get("block"))).toEqual([
      "component",
      "subcomponent",
    ]);
    expect(tree.parentOf.get("component")).toBe("block");
  });

  it("breaks a cycle at its least IRI and keeps the cycle and what hangs under it", () => {
    // B ⊂ A, A ⊂ B, C ⊂ A: every class is drawn, A a root.
    const tree = buildClassTree([
      entry("B", "A"),
      entry("C", "A"),
      entry("A", "B"),
    ]);

    expect(uris(tree.roots)).toEqual(["A"]);
    expect(uris(tree.childrenOf.get("A"))).toEqual(["B", "C"]);
    expect(tree.childrenOf.get("B")).toBeUndefined();
  });

  it("breaks the cycle the same way whatever order the classes come in", () => {
    const tree = buildClassTree([
      entry("A", "B"),
      entry("C", "A"),
      entry("B", "A"),
    ]);

    expect(uris(tree.roots)).toEqual(["A"]);
    expect(uris(tree.childrenOf.get("A"))).toEqual(["C", "B"]);
  });

  it("makes a class that is its own superclass a root", () => {
    const tree = buildClassTree([
      entry("self", "self"),
      entry("under", "self"),
    ]);

    expect(uris(tree.roots)).toEqual(["self"]);
    expect(uris(tree.childrenOf.get("self"))).toEqual(["under"]);
  });

  it("counts a class listed twice once, where it is first listed", () => {
    const tree = buildClassTree([entry("a"), entry("b", "a"), entry("a")]);

    expect(uris(tree.roots)).toEqual(["a"]);
  });
});

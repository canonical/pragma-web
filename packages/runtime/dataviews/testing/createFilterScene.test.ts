import { describe, expect, it } from "vitest";
import createFilterScene from "./createFilterScene.js";

describe("createFilterScene", () => {
  it("reads one field's conjuncts from the query it opens at", () => {
    const scene = createFilterScene(
      { field: "name", kind: "text" },
      "name__contains=a",
    );
    expect(scene.label).toBe("name");
    expect(scene.offered).toContain("is");
    expect(scene.conjuncts).toMatchObject([
      { predicate: { operator: "contains", operands: ["a"] } },
    ]);
    expect(scene.readTyped("name:is")).toBeNull();
  });
});

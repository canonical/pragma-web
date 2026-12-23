import { describe, expect, it } from "vitest";
import createFiltersScene from "./createFiltersScene.js";

describe("createFiltersScene", () => {
  it("reads one field's records from the query it opens at", () => {
    const scene = createFiltersScene(
      { field: "name", kind: "text" },
      "name__contains=a",
    );
    expect(scene.label).toBe("name");
    expect(scene.offered).toContain("is");
    expect(scene.findHandle("contains").applied.get()).toEqual({
      kind: "value",
      value: "a",
    });
    expect(scene.match).toBeNull();
  });

  it("opens at no query", () => {
    const scene = createFiltersScene({ field: "name", kind: "text" });
    expect(scene.group.state.get().slice.filter).toEqual([]);
  });
});

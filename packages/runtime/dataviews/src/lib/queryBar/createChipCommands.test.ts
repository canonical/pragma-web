import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";

describe("createChipCommands", () => {
  it("removes a clause, and moves the stop to the next", () => {
    const { chips, editing, listFilter } = createQueryBarParts(
      "name__contains=a&status=failed",
    );
    chips.remove("name__contains__0");
    expect(listFilter()).toEqual(["status isAny failed"]);
    expect(editing.readWish()).toEqual({
      kind: "item",
      item: "status__isAny__0",
    });
    expect(() => chips.remove("name__contains__0")).toThrow("no clause");
  });

  it("edits a part of one, the clause open elsewhere applied first", () => {
    const { chips, clause, editing, view, readDraft, listFilter } =
      createQueryBarParts("name__contains=a&status=failed");
    clause.openPart(readDraft(), "value");
    clause.typePart("b");
    const located = view.locate("status__isAny__0:operator");
    if (located.kind !== "part") throw new Error("the part stands");
    chips.edit(located);
    expect(listFilter()).toContain("name contains b");
    expect(editing.readOpen()).toMatchObject({
      draft: { field: "status" },
      part: "operator",
    });
  });

  it("merges a conflict, and clears it all", () => {
    const { chips, listClauses, listFilter, said } = createQueryBarParts(
      "cores__gte=3&cores__lte=1",
    );
    chips.merge("nowhere");
    expect(said).toEqual([]);
    chips.merge("cores__crossed-bounds");
    expect([...listFilter()].sort()).toEqual(["cores gte 1", "cores lte 3"]);
    chips.clear();
    expect(listClauses()).toEqual([]);
    expect(said).toHaveLength(2);
  });
});

import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";

describe("createClauseEdit", () => {
  it("writes a complete clause and says it", () => {
    const { clause, readDraft, listFilter, said } =
      createQueryBarParts("name__contains=a");
    clause.openPart(readDraft(), "value");
    clause.commit({ ...readDraft(), operands: ["b"] }, "enter");
    expect(listFilter()).toEqual(["name contains b"]);
    expect(said).toHaveLength(1);
  });

  it("drops one that lacks a part, and leaves the query alone", () => {
    const { clause, editing, readDraft, listFilter } =
      createQueryBarParts("name__contains=a");
    const draft = { ...readDraft(), field: "cores", operands: [] };
    expect(clause.isComplete(draft)).toBe(false);
    clause.openPart(draft, "value");
    clause.commit(draft, "forward");
    expect(listFilter()).toEqual(["name contains a"]);
    expect(editing.readOpen()).toBeNull();
    expect(editing.readWish()).toEqual({
      kind: "beyond",
      direction: "forward",
    });
  });

  it.each(["enter", "forward", "backward"] as const)(
    "keeps a refused one open and says why, committed %s",
    (way) => {
      const { clause, editing, readDraft, listFilter, said } =
        createQueryBarParts("name__contains=a");
      const draft = { ...readDraft(), field: "cores", operands: ["b"] };
      clause.openPart(draft, "value");
      clause.commit(draft, way);
      expect(listFilter()).toEqual(["name contains a"]);
      expect(editing.readOpen()).toMatchObject({ draft, part: "value" });
      expect(editing.read().invalid).toMatch(/cores/);
      expect(editing.readWish()).not.toHaveProperty("kind", "beyond");
      expect(said).toEqual([expect.stringMatching(/cores/)]);
    },
  );

  it("drops a refused one that focus leaves, and says why", () => {
    const { clause, editing, readDraft, listFilter, said } =
      createQueryBarParts("name__contains=a");
    const draft = { ...readDraft(), field: "cores", operands: ["b"] };
    clause.openPart(draft, "value");
    clause.commit(draft, "blur");
    expect(listFilter()).toEqual(["name contains a"]);
    expect(editing.readOpen()).toBeNull();
    expect(said).toEqual([expect.stringMatching(/cores/)]);
  });

  it("begins a clause on the field chosen, and nothing else", () => {
    const { clause, editing } = createQueryBarParts();
    expect(() => clause.choose({ kind: "value", operand: "a" })).toThrow(
      "fields alone",
    );
    clause.choose({ kind: "field", field: "name" });
    expect(editing.readOpen()).toMatchObject({
      draft: { origin: null, field: "name", operator: null },
      part: "operator",
    });
  });

  it("moves on to the value once a whole symbol is typed", () => {
    const { clause, editing } = createQueryBarParts();
    clause.choose({ kind: "field", field: "cores" });
    clause.typePart(">=4");
    expect(editing.readOpen()).toMatchObject({
      draft: { operator: "gte" },
      part: "value",
      typed: "4",
    });
  });
});

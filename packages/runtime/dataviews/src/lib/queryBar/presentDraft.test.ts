import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import type { QueryBarPart } from "../clauses/index.js";
import presentDraft from "./presentDraft.js";
import type { PredicateDraft } from "./types.js";

describe("presentDraft", () => {
  const parts = createQueryBarParts("status=failed");
  const words = parts.scope.readWords();
  const applied = parts.readDraft();
  const present = (draft: PredicateDraft, part: QueryBarPart) =>
    presentDraft(draft, { draft, part, typed: "", invalid: null }, null, words);

  it("shows a closed clause by its three parts", () => {
    expect(presentDraft(applied, null, "/x", words)).toMatchObject({
      kind: "filter",
      label: "status is failed",
      removeHref: "/x",
      parts: [{ shown: "status" }, { spoken: "is" }, { shown: "failed" }],
      entry: null,
    });
  });

  it("puts the entry in the open part's place, beside a set's values", () => {
    expect(present(applied, "operator")).toMatchObject({
      parts: [{ part: "field" }, { part: "value" }],
      entry: { part: "operator", position: 1 },
    });
    expect(present(applied, "value")).toMatchObject({
      parts: [{ part: "field" }, { part: "operator" }, { part: "value" }],
      entry: { position: 3 },
    });
  });

  it("shows only what a clause being built has so far", () => {
    const draft = { ...applied, origin: null, operator: null, operands: [] };
    expect(present(draft, "operator")).toMatchObject({
      kind: "draft",
      parts: [{ part: "field" }],
      entry: { id: "draft:entry" },
    });
    expect(
      present({ ...draft, operator: "isAny" }, "value").parts,
    ).toHaveLength(2);
  });
});

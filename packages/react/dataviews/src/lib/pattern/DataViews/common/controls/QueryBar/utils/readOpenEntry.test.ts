import { describe, expect, it } from "vitest";
import type { QueryBarDraft, QueryBarSession } from "../types.js";
import readOpenEntry from "./readOpenEntry.js";

const idle: QueryBarSession = {
  text: "",
  draft: null,
  part: null,
  typed: "",
  invalid: null,
  activeItem: "entry",
  focus: null,
};

const built: QueryBarDraft = {
  kind: "predicate",
  origin: null,
  field: "status",
  operator: null,
  operands: [],
};

describe("readOpenEntry", () => {
  it("narrows a session whose Entry is open on a field's clause", () => {
    const open = { ...idle, draft: built, part: "operator" as const };
    expect(readOpenEntry(open)).toEqual(open);
  });

  it("throws for the search's draft, and for an Entry that is not open", () => {
    expect(() =>
      readOpenEntry({
        ...idle,
        draft: { kind: "search", origin: { id: "q", ref: null }, text: "" },
        part: "search",
      }),
    ).toThrow("only an Entry on a field's clause hears its keys");
    expect(() => readOpenEntry({ ...idle, draft: built })).toThrow(
      "only an open Entry hears its keys",
    );
  });
});

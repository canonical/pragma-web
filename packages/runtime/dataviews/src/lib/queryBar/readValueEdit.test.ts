import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readValueEdit from "./readValueEdit.js";

describe("readValueEdit", () => {
  it("empties a set as it applied, and keeps anything else", () => {
    const { scope, readDraft } = createQueryBarParts("status=failed");
    const draft = readDraft();
    expect(readValueEdit(draft, scope.schema).operands).toEqual([]);
    const built = { ...draft, origin: null };
    expect(readValueEdit(built, scope.schema)).toBe(built);
    const picked = { ...draft, operands: ["new"] };
    expect(readValueEdit(picked, scope.schema)).toBe(picked);
  });

  it("keeps a typed value to edit", () => {
    const { scope, readDraft } = createQueryBarParts("name__contains=a");
    const draft = readDraft();
    expect(readValueEdit(draft, scope.schema)).toBe(draft);
  });
});

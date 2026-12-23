import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import type { QueryBarOption } from "../clauses/index.js";
import readTypedDraft from "./readTypedDraft.js";

describe("readTypedDraft", () => {
  const { scope, readDraft } = createQueryBarParts("cores__gte=2");
  const draft = readDraft();
  const read = (
    typed: string,
    more: Partial<Parameters<typeof readTypedDraft>[0]> = {},
  ) =>
    readTypedDraft({
      draft,
      part: "value",
      typed,
      options: [],
      words: scope.readWords(),
      capabilities: scope.capabilities,
      ...more,
    });
  const preset: QueryBarOption = {
    id: "many",
    label: "Many",
    choice: {
      kind: "preset",
      preset: {
        label: "Many",
        resolve: () => ({ operator: "gte", operands: [9] }),
      },
    },
  };

  it("reads a value, or says why it cannot", () => {
    expect(read("4")).toMatchObject({ operands: [4] });
    expect(read("x")).toHaveProperty("reason");
    expect(read("")).toBe(draft);
    expect(read("2")).toBe(draft);
  });

  it("takes a preset by its name, or the one left", () => {
    expect(read("many", { options: [preset] })).toMatchObject({
      operands: [9],
    });
    expect(read("ma", { options: [preset] })).toMatchObject({ operands: [9] });
    expect(read("ma", { options: [preset, preset] })).toHaveProperty("reason");
  });

  it("takes an operator spelled whole, and leaves the rest", () => {
    const atMost: QueryBarOption = {
      id: "lte",
      label: "at most",
      choice: { kind: "operator", operator: "lte", operands: null },
    };
    const part = "operator" as const;
    expect(read("At most", { part, options: [atMost] })).toMatchObject({
      operator: "lte",
    });
    expect(read("at", { part, options: [atMost] })).toBe(draft);
  });
});

import { describe, expect, it } from "vitest";
import type { QueryBarOption } from "../clauses/index.js";
import isSelectable from "./isSelectable.js";

describe("isSelectable", () => {
  const option: QueryBarOption = {
    id: "a",
    label: "a",
    choice: { kind: "value", operand: "a" },
  };

  it("refuses what is held already, and what cannot be chosen", () => {
    expect(isSelectable(option)).toBe(true);
    expect(isSelectable({ ...option, current: true })).toBe(false);
    expect(isSelectable({ ...option, disabled: true })).toBe(false);
  });
});

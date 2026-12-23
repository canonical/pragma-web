import { describe, expect, it } from "vitest";
import type { QueryBarOption } from "../clauses/index.js";
import moveHighlight from "./moveHighlight.js";

/** Options by id, those in capitals held by the clause already. */
const listOptions = (ids: string): readonly QueryBarOption[] =>
  [...ids].map((id) => ({
    id,
    label: id,
    current: id !== id.toLowerCase(),
    choice: { kind: "value", operand: id },
  }));

describe("moveHighlight", () => {
  it("wraps past either end", () => {
    expect(moveHighlight(listOptions("abc"), "c", 1)).toBe("a");
    expect(moveHighlight(listOptions("abc"), "a", -1)).toBe("c");
    expect(moveHighlight(listOptions("abc"), null, -1)).toBe("c");
  });

  it("goes on over what is held, the way it moves", () => {
    expect(moveHighlight(listOptions("aBcd"), "a", 1)).toBe("c");
    expect(moveHighlight(listOptions("abCd"), "d", -1)).toBe("b");
  });

  it("highlights nothing where nothing can be chosen", () => {
    expect(moveHighlight(listOptions("AB"), null, 1)).toBeNull();
    expect(moveHighlight([], null, -1)).toBeNull();
  });
});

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
  it("goes round past either end where it is told to", () => {
    expect(moveHighlight(listOptions("abc"), "c", 1, true)).toBe("a");
    expect(moveHighlight(listOptions("abc"), "a", -1, true)).toBe("c");
    expect(moveHighlight(listOptions("abc"), null, -1, true)).toBe("c");
  });

  it("stops at either end where it is not", () => {
    expect(moveHighlight(listOptions("abc"), "a", 10, false)).toBe("c");
    expect(moveHighlight(listOptions("abc"), "c", 10, false)).toBe("c");
    expect(moveHighlight(listOptions("abc"), "c", -10, false)).toBe("a");
    expect(moveHighlight(listOptions("abc"), "a", -10, false)).toBe("a");
    expect(moveHighlight(listOptions("abc"), null, 10, false)).toBe("c");
    expect(moveHighlight(listOptions("abc"), null, -10, false)).toBe("a");
    expect(moveHighlight(listOptions("abcd"), "a", 2, false)).toBe("c");
  });

  it("turns back at an end the clause holds already", () => {
    expect(moveHighlight(listOptions("abcD"), "a", 10, false)).toBe("c");
    expect(moveHighlight(listOptions("Abcd"), "d", -10, false)).toBe("b");
    expect(moveHighlight(listOptions("Abcd"), "b", -10, false)).toBe("b");
  });

  it("goes on over what is held, the way it moves", () => {
    expect(moveHighlight(listOptions("aBcd"), "a", 1, true)).toBe("c");
    expect(moveHighlight(listOptions("abCd"), "d", -1, true)).toBe("b");
  });

  it("highlights nothing where nothing can be chosen", () => {
    expect(moveHighlight(listOptions("AB"), null, 1, true)).toBeNull();
    expect(moveHighlight([], null, -1, true)).toBeNull();
    expect(moveHighlight([], null, 10, false)).toBeNull();
  });
});

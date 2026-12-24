import { describe, expect, it } from "vitest";
import { VIRTUALIZED } from "./constants.js";

describe("VIRTUALIZED", () => {
  it("is a key of its own, which no registry hands out", () => {
    expect(typeof VIRTUALIZED).toBe("symbol");
    expect(Symbol.keyFor(VIRTUALIZED)).toBeUndefined();
  });
});

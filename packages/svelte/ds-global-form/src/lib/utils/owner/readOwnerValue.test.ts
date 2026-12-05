import { describe, expect, it, vi } from "vitest";
import readOwnerValue from "./readOwnerValue.js";

describe("readOwnerValue", () => {
  it("reads through the owner's getValue when it has one", () => {
    const getValue = vi.fn(() => "from getValue");
    const owner = { values: { a: { b: "from values" } }, setValue: vi.fn() };
    expect(
      readOwnerValue({ ...owner, getValue: getValue as never }, "a.b"),
    ).toBe("from getValue");
    expect(getValue).toHaveBeenCalledWith("a.b");
  });

  it("reads the path in the owner's values otherwise", () => {
    const owner = { values: { a: [{ b: "c" }] }, setValue: vi.fn() };
    expect(readOwnerValue(owner, "a.0.b")).toBe("c");
    expect(readOwnerValue(owner, "a[0].b" as never)).toBe("c");
  });
});

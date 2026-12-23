import { describe, expect, it } from "vitest";
import moveRovingStop from "./moveRovingStop.js";
import type { KeyPress } from "./types.js";

/** Where a key leads from the middle of three controls, or from another. */
const moveBy = (press: Partial<KeyPress>, active = "b") =>
  moveRovingStop(["a", "b", "c"], active, {
    key: "ArrowRight",
    shift: false,
    modified: false,
    composing: false,
    caret: null,
    ...press,
  });

describe("moveRovingStop", () => {
  it("moves one control either way, and stays at the ends", () => {
    expect(moveBy({})).toBe("c");
    expect(moveBy({ key: "ArrowLeft" })).toBe("a");
    expect(moveBy({}, "c")).toBeNull();
    expect(moveBy({ key: "ArrowLeft" }, "a")).toBeNull();
    expect(moveBy({ key: "Home" })).toBeNull();
  });

  it.each(["modified", "shift"])("leaves an arrow with %s held", (held) => {
    expect(moveBy({ [held]: true })).toBeNull();
    expect(moveBy({ key: "ArrowLeft", [held]: true })).toBeNull();
    expect(moveBy({ [held]: true, caret: "both" })).toBeNull();
  });

  it("swaps the arrows where text runs right to left", () => {
    expect(moveBy({ direction: "rtl" })).toBe("a");
    expect(moveBy({ key: "ArrowLeft", direction: "rtl" })).toBe("c");
  });

  it("swaps the end of the text an arrow leaves by, right to left", () => {
    expect(moveBy({ caret: "start", direction: "rtl" })).toBe("a");
    expect(moveBy({ caret: "end", direction: "rtl" })).toBeNull();
    const left = { key: "ArrowLeft", direction: "rtl" } as const;
    expect(moveBy({ ...left, caret: "end" })).toBe("c");
    expect(moveBy({ ...left, caret: "start" })).toBeNull();
  });

  it("leaves the arrow to a caret that can still move", () => {
    expect(moveBy({ caret: "start" })).toBeNull();
    expect(moveBy({ caret: "inside" })).toBeNull();
    expect(moveBy({ caret: "end" })).toBe("c");
    expect(moveBy({ caret: "both" })).toBe("c");
    expect(moveBy({ key: "ArrowLeft", caret: "start" })).toBe("a");
  });
});

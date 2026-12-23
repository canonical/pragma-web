import { describe, expect, it } from "vitest";
import { FOCUSABLE, TABBABLE, TABBABLE_ATTRIBUTES } from "./constants.js";

describe("the focus constants", () => {
  it("watch every attribute that decides what Tab reaches", () => {
    const read = [...TABBABLE.matchAll(/\[([a-z-]+)|:(disabled)/g)].map(
      ([, attribute, state]) => attribute ?? state,
    );
    expect(read).toContain("tabindex");
    expect(TABBABLE_ATTRIBUTES).toEqual(expect.arrayContaining(read));
  });

  it("let a script focus what Tab passes over", () => {
    expect(FOCUSABLE.split(", ")).toContain("[tabindex]");
  });
});

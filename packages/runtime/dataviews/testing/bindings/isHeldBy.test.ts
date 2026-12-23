// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import isHeldBy from "./isHeldBy.js";

describe("isHeldBy", () => {
  it("holds for what is inside, in a shadow root too, and for nothing else", () => {
    const outer = document.createElement("div");
    const host = document.createElement("div");
    const inner = document.createElement("b");
    host.attachShadow({ mode: "open" }).append(inner);
    outer.append(host);
    expect(isHeldBy(outer, outer)).toBe(true);
    expect(isHeldBy(inner, outer)).toBe(true);
    expect(isHeldBy(outer, host)).toBe(false);
    expect(isHeldBy(null, outer)).toBe(false);
  });
});

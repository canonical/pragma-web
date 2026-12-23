// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import isInside from "./isInside.js";

describe("isInside", () => {
  it("holds for the part itself and what is in its shadow roots", () => {
    const part = document.createElement("div");
    const host = document.createElement("div");
    const button = document.createElement("button");
    host.attachShadow({ mode: "open" }).append(button);
    part.append(host);
    expect(isInside(part, part)).toBe(true);
    expect(isInside(button, part)).toBe(true);
    expect(isInside(part, host)).toBe(false);
  });
});

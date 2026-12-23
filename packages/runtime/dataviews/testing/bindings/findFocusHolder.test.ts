// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import findFocusHolder from "./findFocusHolder.js";

afterEach(() => {
  document.body.replaceChildren();
});

describe("findFocusHolder", () => {
  it("finds the focused element inside the shadow roots holding it", () => {
    expect(findFocusHolder()).toBe(document.body);
    const host = document.createElement("div");
    const button = document.createElement("button");
    host.attachShadow({ mode: "open" }).append(button);
    document.body.append(host);
    button.focus();
    expect(document.activeElement).toBe(host);
    expect(findFocusHolder()).toBe(button);
  });
});

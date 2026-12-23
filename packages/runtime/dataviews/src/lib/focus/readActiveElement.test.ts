// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import readActiveElement from "./readActiveElement.js";

afterEach(() => {
  document.body.replaceChildren();
});

describe("readActiveElement", () => {
  it("is null where focus is lost", () => {
    expect(readActiveElement(document)).toBeNull();
  });

  it("reads the control inside the shadow roots around it", () => {
    const host = document.createElement("div");
    const button = document.createElement("button");
    host.attachShadow({ mode: "open" }).append(button);
    document.body.append(host);
    button.focus();
    expect(document.activeElement).toBe(host);
    expect(readActiveElement(document)).toBe(button);
  });
});

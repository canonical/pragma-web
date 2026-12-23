// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import findFlatParent from "./findFlatParent.js";

describe("findFlatParent", () => {
  it("reads the parent, and none for an element in no document", () => {
    const child = document.createElement("span");
    expect(findFlatParent(child)).toBeNull();
    document.body.append(child);
    expect(findFlatParent(child)).toBe(document.body);
  });

  it("reads the slot an element is drawn in, and the host of a shadow root", () => {
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    const slot = document.createElement("slot");
    const child = document.createElement("span");
    root.append(slot);
    host.append(child);
    expect(findFlatParent(child)).toBe(slot);
    expect(findFlatParent(slot)).toBe(host);
  });
});

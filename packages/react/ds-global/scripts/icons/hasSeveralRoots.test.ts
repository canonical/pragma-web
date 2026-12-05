import { describe, expect, it } from "vitest";
import hasSeveralRoots from "./hasSeveralRoots.js";
import type { JsxTag } from "./types.js";

const open: JsxTag = { kind: "open", name: "g", attributes: [] };
const close: JsxTag = { kind: "close", name: "g", attributes: [] };
const path: JsxTag = { kind: "self", name: "path", attributes: [] };

describe("hasSeveralRoots", () => {
  it("is false for one root element", () => {
    expect(hasSeveralRoots([open, path, path, close])).toBe(false);
  });

  it("is true for sibling root elements", () => {
    expect(hasSeveralRoots([open, path, close, path])).toBe(true);
  });
});

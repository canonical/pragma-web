import { describe, expect, it } from "vitest";
import type { MarkdownContent } from "../tree/types.js";
import filterDrawnChildren from "./filterDrawnChildren.js";

const children: MarkdownContent[] = [
  { type: "text", value: "\n" },
  { type: "element", tagName: "td", properties: {}, children: [] },
  { type: "text", value: "x" },
];

describe("filterDrawnChildren", () => {
  it("leaves out whitespace directly inside a table section", () => {
    expect(filterDrawnChildren("tr", children)).toEqual(children.slice(1));
  });

  it("keeps every child elsewhere", () => {
    expect(filterDrawnChildren("p", children)).toBe(children);
  });
});

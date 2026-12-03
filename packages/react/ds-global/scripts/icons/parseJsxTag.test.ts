import { describe, expect, it } from "vitest";
import parseJsxTag from "./parseJsxTag.js";

describe("parseJsxTag", () => {
  it("reads an opening tag", () => {
    expect(parseJsxTag('<g clip-path="url(#a)">')).toEqual({
      kind: "open",
      name: "g",
      attributes: ['clipPath="url(#a)"'],
    });
  });

  it("reads a self-closing tag", () => {
    expect(parseJsxTag('<path d="M0 0"/>')).toEqual({
      kind: "self",
      name: "path",
      attributes: ['d="M0 0"'],
    });
  });

  it("reads a closing tag", () => {
    expect(parseJsxTag("</g>")).toEqual({
      kind: "close",
      name: "g",
      attributes: [],
    });
  });
});

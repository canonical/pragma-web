import { describe, expect, it } from "vitest";
import toMarkdownError from "./toMarkdownError.js";

describe("toMarkdownError", () => {
  it("takes the position of a parser message", () => {
    expect(toMarkdownError({ reason: "Bad", line: 2, column: 4 })).toEqual({
      line: 2,
      column: 4,
      message: "Bad",
    });
  });

  it("takes the position a message names when it has none", () => {
    expect(
      toMarkdownError({ reason: "Expected a closing tag for `<A>` (3:1-3:4)" }),
    ).toMatchObject({ line: 3, column: 1 });
  });

  it("starts at the beginning of the text when nothing gives a position", () => {
    expect(toMarkdownError({ reason: "Bad" })).toEqual({
      line: 1,
      column: 1,
      message: "Bad",
    });
  });

  it("rethrows anything that is not a parser message", () => {
    const fault = new Error("fault");

    expect(() => toMarkdownError(fault)).toThrow(fault);
  });
});

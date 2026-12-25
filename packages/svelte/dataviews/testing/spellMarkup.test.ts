// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import spellMarkup from "./spellMarkup.js";

describe("spellMarkup", () => {
  it("holds the spaces at the inner edges of an element in the line", () => {
    expect(spellMarkup("<p><span> 12 </span>rows</p>")).toBe(
      ["<p>", "  <span>", '    " 12 "', '  "rows"'].join("\n"),
    );
  });

  it("holds a space between two elements in the line, code among them", () => {
    expect(spellMarkup("<p><code>a</code> <em>b</em></p>")).toBe(
      ["<p>", "  <code>", '    "a"', '  " "', "  <em>", '    "b"'].join("\n"),
    );
  });

  it.each(["div", "button"])(
    "drops the spaces at the inner edges of a %s, which draws none",
    (name) => {
      expect(spellMarkup(`<${name}> <b>12</b> rows </${name}>`)).toBe(
        [`<${name}>`, "  <b>", '    "12"', '  " rows"'].join("\n"),
      );
    },
  );
});

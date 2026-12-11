import { describe, expect, it } from "vitest";
import findBraceEnds from "./findBraceEnds.js";
import lexTag from "./lexTag.js";

/** Lex the tag at the start of a text. */
function lex(text: string) {
  const ends = findBraceEnds(text);
  return lexTag(text, 0, {
    decode: (value) => value.replace("&amp;", "&"),
    findBraceEnd: (offset) => ends[offset] as number,
  });
}

describe("lexTag", () => {
  it("lexes names, members, attributes and the end of a tag", () => {
    expect(lex(`<A.b:c x="1 &amp; 2" y='z' bare\n  data-q = "r" />`)).toEqual({
      start: 0,
      end: 49,
      name: "A.b:c",
      closing: false,
      selfClosing: true,
      attributes: [
        { name: "x", value: "1 & 2", offset: 7 },
        { name: "y", value: "z", offset: 21 },
        { name: "bare", value: true, offset: 27 },
        { name: "data-q", value: "r", offset: 34 },
      ],
      problems: [],
    });
  });

  it("lexes fragments and closing tags", () => {
    expect(lex("<>")).toMatchObject({ name: null, end: 2 });
    expect(lex("</>")).toMatchObject({ name: null, closing: true, end: 3 });
    expect(lex("</A >")).toMatchObject({ name: "A", closing: true, end: 5 });
  });

  it("lexes brace values and spreads as problems", () => {
    expect(lex("<A x={1} {...y}>")).toMatchObject({
      attributes: [
        {
          name: "x",
          value: true,
          problem: "Attribute `x` must be a quoted string",
        },
      ],
      problems: [{ message: "Spread attributes are not allowed", offset: 9 }],
    });
  });

  it.each([
    "<1>",
    "<A",
    "<A x",
    "<Ax=1>",
    '<A x="1>',
    "<A x={1>",
    "<A {x>",
    "<A x=1>",
    "</A x>",
    "</A/>",
    "<A -x>",
  ])("lexes no tag in %j", (text) => {
    expect(lex(text)).toBeUndefined();
  });
});

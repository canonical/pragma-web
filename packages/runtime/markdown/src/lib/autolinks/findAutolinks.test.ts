import { describe, expect, it } from "vitest";
import findAutolinks from "./findAutolinks.js";

describe("findAutolinks", () => {
  it.each([
    ["no link here", [{ text: "no link here" }]],
    [
      "see www.example.com.",
      [
        { text: "see " },
        { text: "www.example.com", href: "http://www.example.com" },
        { text: "." },
      ],
    ],
    [
      "https://a.example/x?y=(z)) ok",
      [
        {
          text: "https://a.example/x?y=(z)",
          href: "https://a.example/x?y=(z)",
        },
        { text: ") ok" },
      ],
    ],
    [
      "www.a.example/q=(b))+ok",
      [
        {
          text: "www.a.example/q=(b))+ok",
          href: "http://www.a.example/q=(b))+ok",
        },
      ],
    ],
    [
      "www.a.example/q&hl; www.b.example/q&amp;x",
      [
        { text: "www.a.example/q", href: "http://www.a.example/q" },
        { text: "&hl; " },
        { text: "www.b.example/q&amp;x", href: "http://www.b.example/q&amp;x" },
      ],
    ],
    [
      "www.a.example/x&1; www.b.example/y&a",
      [
        { text: "www.a.example/x&1", href: "http://www.a.example/x&1" },
        { text: "; " },
        { text: "www.b.example/y&a", href: "http://www.b.example/y&a" },
      ],
    ],
    [
      "www.a.example/]x www.b.example/](",
      [
        { text: "www.a.example/]x", href: "http://www.a.example/]x" },
        { text: " " },
        { text: "www.b.example/", href: "http://www.b.example/" },
        { text: "](" },
      ],
    ],
    ["a@b.example", [{ text: "a@b.example", href: "mailto:a@b.example" }]],
    ["a@b.example1 a@b. a@b", [{ text: "a@b.example1 a@b. a@b" }]],
    [
      "www._.example www.",
      [
        { text: "www._.example " },
        { text: "www", href: "http://www" },
        { text: "." },
      ],
    ],
    ["http:// x https://! x", [{ text: "http:// x https://! x" }]],
    ["x http://a.b_c y", [{ text: "x http://a.b_c y" }]],
    [
      "x http://a.b.é_c y",
      [
        { text: "x " },
        { text: "http://a.b.é_c", href: "http://a.b.é_c" },
        { text: " y" },
      ],
    ],
  ])("splits %j", (text, pieces) => {
    expect(findAutolinks(text)).toEqual(pieces);
  });

  it("finds URLs after punctuation the parser does not link after", () => {
    expect(findAutolinks('"www.a.example" "http://b.example/c."')).toEqual([
      { text: '"' },
      { text: "www.a.example", href: "http://www.a.example" },
      { text: '" "' },
      { text: "http://b.example/c", href: "http://b.example/c" },
      { text: '."' },
    ]);
  });

  it("checks the last two parts of a domain found in text", () => {
    expect(findAutolinks('"www.a_b.c.example" "www.example"')).toEqual([
      { text: '"' },
      { text: "www.a_b.c.example", href: "http://www.a_b.c.example" },
      { text: '" "' },
      { text: "www.example", href: "http://www.example" },
      { text: '"' },
    ]);
    expect(findAutolinks('"www.a.b_c" "https://x"')).toEqual([
      { text: '"www.a.b_c" "' },
      { text: "https://x", href: "https://x" },
      { text: '"' },
    ]);
  });

  it("finds addresses the parser leaves", () => {
    expect(findAutolinks("/a@b.example")).toEqual([
      { text: "/" },
      { text: "a@b.example", href: "mailto:a@b.example" },
    ]);
    expect(findAutolinks("/a@b.c_ /a@b.c_")).toEqual([
      { text: "/a@b.c_ /a@b.c_" },
    ]);
  });

  it("keeps the parenthesis of a trail that closes one of the URL", () => {
    expect(findAutolinks('"www.a.example/(b"))')).toEqual([
      { text: '"' },
      { text: 'www.a.example/(b")', href: 'http://www.a.example/(b")' },
      { text: ")" },
    ]);
  });

  it("finds links in linear time", () => {
    const size = 60_000;
    const texts = [
      `www.${"a_.".repeat(size / 3)}`,
      `"www.a_.`.repeat(size / 8),
      `${"a.".repeat(size / 2)}a@b.c1`,
      `www.a.example/${"!".repeat(size)}x`,
      `/a@${"b.".repeat(size / 2)}c1 /a@b.c1`.repeat(1),
    ];
    for (const text of texts) {
      // The least of three runs: load on the machine only ever adds time.
      let least = Number.POSITIVE_INFINITY;
      for (let run = 0; run < 3; run += 1) {
        const start = performance.now();
        findAutolinks(text);
        least = Math.min(least, performance.now() - start);
      }
      expect(least).toBeLessThan(2_000);
    }
  });
});

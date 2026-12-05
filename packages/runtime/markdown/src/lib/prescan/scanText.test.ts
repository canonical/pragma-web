import { readFileSync } from "node:fs";
import { tests as specExamples } from "commonmark-spec";
import { describe, expect, it } from "vitest";
import {
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "../../testing/corpus.js";
import * as fixtures from "../../testing/fixtures.js";
import { DEFAULT_LIMITS } from "../limits/index.js";
import { readMarkdown } from "../readMarkdown/index.js";
import scanText from "./scanText.js";

/** Repeat a piece until the text is about `size` characters long. */
function repeat(piece: string, size: number): string {
  return piece.repeat(Math.max(1, Math.floor(size / piece.length)));
}

/** Nest a middle between openings and closings, about `size` characters. */
function nest(open: string, middle: string, close: string, size: number) {
  const count = Math.max(
    1,
    Math.floor((size - middle.length) / (open.length + close.length)),
  );
  return open.repeat(count) + middle + close.repeat(count);
}

/**
 * The structures that make the parser take time growing faster than the
 * text, each as a generator of a text about `size` characters long. Measured
 * unbounded, several of them take seconds at 16 KB.
 */
const slowFamilies: readonly (readonly [string, (size: number) => string])[] = [
  ["nested emphasis *", (size) => nest("*", "a", "*", size)],
  ["nested emphasis _", (size) => nest("_", "a", "_", size)],
  ["nested emphasis *_", (size) => nest("*_", "a", "_*", size)],
  ["emphasis chain *a", (size) => repeat("*a", size)],
  ["emphasis chain a**", (size) => repeat("a**", size)],
  ["strikethrough chain ~a", (size) => repeat("~a", size)],
  ["nested link labels", (size) => nest("[", "a", "](b)", size)],
  ["nested images", (size) => nest("![", "a", "](b)", size)],
  ["nested blockquotes", (size) => `${repeat("> ", size)}a`],
  ["chained list markers", (size) => `${repeat("- ", size)}a`],
  ["chained ordered markers", (size) => `${repeat("1. ", size)}a`],
  [
    "indented nested lists",
    (size) => {
      let text = "";
      for (let depth = 0; text.length < size; depth += 1) {
        text += `${"  ".repeat(depth)}- x\n`;
      }
      return text;
    },
  ],
  [
    "footnotes",
    (size) => {
      let text = "";
      for (let index = 0; text.length < size; index += 1) {
        text += `x[^${index}]\n\n[^${index}]: y\n\n`;
      }
      return text;
    },
  ],
  ["footnote references", (size) => `${repeat("[^a] ", size)}\n\n[^a]: y`],
  ["setext headings", (size) => repeat("a\n=\n", size)],
  ["setext headings, separated", (size) => repeat("a\n=\n\n", size)],
  ["setext level-2 headings", (size) => repeat("a\n-\n", size)],
  ["separate blockquotes", (size) => repeat("> a\n\n", size)],
  ["admonitions", (size) => repeat("> [!NOTE]\n> a\n\n", size)],
  [
    "nested inline tags",
    (size) => nest('<Link href="/">', "x", "</Link>", size),
  ],
  [
    "nested flow tags",
    (size) => nest('<Callout title="a">\n\n', "x\n\n", "</Callout>\n\n", size),
  ],
];

/** A long, ordinary text that uses every common construct, with tags. */
function ordinaryText(size: number): string {
  let text = "";
  for (let index = 0; text.length < size; index += 1) {
    text += `## Section ${index}\n\nSome *prose* with **bold**, \`code\` and a [link](https://ubuntu.com). Inline <Icon icon="star" /> and <Link href="/docs">docs</Link>.\n\n- item one\n- item two\n\n<Callout title="Note">\n\nBody *em*.\n\n</Callout>\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n`;
  }
  return text;
}

const TAGS = { tags: true } as const;

/** How long a call takes, in milliseconds: the best of three. */
function bestTime(call: () => unknown): number {
  let best = Number.POSITIVE_INFINITY;
  for (let run = 0; run < 3; run += 1) {
    const start = performance.now();
    call();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

describe("scanText", () => {
  it.each(slowFamilies)(
    "refuses %s under 64 KiB, in bounded time",
    (_name, generate) => {
      const text = generate(60_000);
      const tags = ["Callout", "Link"];

      expect(text.length).toBeLessThanOrEqual(DEFAULT_LIMITS.maxLength);
      expect(scanText(text, DEFAULT_LIMITS, TAGS)).toBeDefined();
      const time = bestTime(() => readMarkdown(text, { tags }));
      expect(readMarkdown(text, { tags }).errors).toHaveLength(1);
      // Refused in a few milliseconds; reading such a text unrefused takes
      // seconds. The bound leaves ample room for a busy machine.
      expect(time).toBeLessThan(5_000);
    },
  );

  it("refuses nothing in the corpus, the fixtures or the CommonMark examples", () => {
    const texts = [
      ...[...featureDocuments, ...proseDocuments, ...hostileDocuments].map(
        (document) => document.source,
      ),
      ...Object.values(fixtures).flatMap((value: unknown) =>
        typeof value === "string" ? [value] : [],
      ),
      ...specExamples.map((example) => example.markdown.replace(/→/g, "\t")),
    ];

    expect(
      texts.filter(
        (text) => scanText(text, DEFAULT_LIMITS, TAGS) !== undefined,
      ),
    ).toEqual([]);
  });

  it.each([
    ["this package's README", "../../../README.md"],
    ["the React package's README", "../../../../../react/markdown/README.md"],
  ])("refuses nothing in %s", (_name, path) => {
    const text = readFileSync(new URL(path, import.meta.url), "utf8");

    expect(scanText(text, DEFAULT_LIMITS, TAGS)).toBeUndefined();
  });

  it("scans in linear time", () => {
    const unbounded = Object.fromEntries(
      Object.keys(DEFAULT_LIMITS).map((name) => [
        name,
        Number.POSITIVE_INFINITY,
      ]),
    ) as typeof DEFAULT_LIMITS;
    const generators: readonly ((size: number) => string)[] = [
      ordinaryText,
      (size) => repeat("<A", size),
      (size) => repeat("`a``", size),
      ...slowFamilies.map(([, generate]) => generate),
    ];
    for (const generate of generators) {
      const small = generate(65_536);
      const large = generate(262_144);
      // Four times the text should take about four times as long; a
      // quadratic scan would take sixteen. Times under a millisecond are
      // rounded up, so timer noise cannot fail the test.
      const ratio =
        Math.max(
          1,
          bestTime(() => scanText(large, unbounded, TAGS)),
        ) /
        Math.max(
          1,
          bestTime(() => scanText(small, unbounded, TAGS)),
        );
      expect(ratio).toBeLessThan(10);
    }
  }, 60_000);

  it.each([
    ["a fenced block", "```\n> > > > > > > > > > > > > > > > > a\n```", 1],
    ["a tilde fence", "~~~\n- - - - - - - - - - - - - - - - - a\n~~~", 1],
    ["a code span", "`[[[[[[[[[[[[[[[[[a]]]]]]]]]]]]]]]]]`", 1],
    [
      "an escaped run",
      "\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*\\*a",
      1,
    ],
    ["a thematic break", "*****************", 1],
    ["stray brackets", "[[[[[[[[[[[[[[[[[[[[ a", 1],
    ["self-closing tags", '<Icon icon="a" />'.repeat(40), 1],
    ["a closing mark at the end of a line", "a </", 1],
  ])("does not count %s", (_name, text) => {
    expect(scanText(text, DEFAULT_LIMITS, TAGS)).toBeUndefined();
  });

  it("counts tags only when the text may use them", () => {
    const text = nest("<Callout>\n\n", "x\n\n", "</Callout>\n\n", 2_000);

    expect(scanText(text, DEFAULT_LIMITS, TAGS)).toBeDefined();
    expect(scanText(text, DEFAULT_LIMITS, { tags: false })).toBeUndefined();
  });

  it("counts an intraword underscore as neither opening nor closing", () => {
    expect(
      scanText(repeat("snake_case ", 4_000), DEFAULT_LIMITS, TAGS),
    ).toBeUndefined();
  });

  it("refuses with the line and column of the structure", () => {
    expect(
      scanText(
        `a\n\nb ${"[".repeat(17)}x${"]".repeat(17)}`,
        DEFAULT_LIMITS,
        TAGS,
      ),
    ).toEqual({
      line: 3,
      column: 21,
      message: "Brackets nest too deep (the limit is 16)",
    });
  });
});

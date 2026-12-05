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

/** How long a call takes, in milliseconds: the median of five runs. */
function medianTime(call: () => unknown): number {
  const times = Array.from({ length: 5 }, () => {
    const start = performance.now();
    call();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return times[2] as number;
}

/** The text sizes growth is measured over: 64 to 512 KiB. */
const GROWTH_SIZES = [65_536, 131_072, 262_144, 524_288];

/**
 * The growth exponent between a linear routine (1) and a quadratic one (2):
 * a measured exponent below it is linear.
 */
const GROWTH_THRESHOLD = 1.5;

/** How many times a growth is measured before a verdict. */
const GROWTH_ATTEMPTS = 3;

/**
 * Measure how a routine's time grows with its input: the least-squares
 * slope of log time over log size across `GROWTH_SIZES`, each time the
 * median of five runs. A linear routine measures about 1, a quadratic one
 * about 2.
 */
function measureGrowth(
  calls: readonly (readonly [number, () => unknown])[],
): number {
  const points = calls.map(([size, call]) => [
    Math.log(size),
    Math.log(Math.max(0.05, medianTime(call))),
  ]);
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const meanX = mean(points.map(([x]) => x as number));
  const meanY = mean(points.map(([, y]) => y as number));
  let covariance = 0;
  let variance = 0;
  for (const [x, y] of points) {
    covariance += ((x as number) - meanX) * ((y as number) - meanY);
    variance += ((x as number) - meanX) ** 2;
  }
  return covariance / variance;
}

/**
 * Measure a routine's growth up to `GROWTH_ATTEMPTS` times, after running
 * it once at every size so the engine has compiled it, and tell whether any
 * measure meets a verdict. Load on the machine makes a single measure stray
 * either way, so a verdict needs only one measure that shows it.
 */
function someGrowth(
  prepare: (size: number) => () => unknown,
  verdict: (exponent: number) => boolean,
): boolean {
  const calls = GROWTH_SIZES.map((size) => [size, prepare(size)] as const);
  for (const [, call] of calls) {
    call();
  }
  for (let attempt = 0; attempt < GROWTH_ATTEMPTS; attempt += 1) {
    if (verdict(measureGrowth(calls))) {
      return true;
    }
  }
  return false;
}

/**
 * A routine known to take quadratic time: it compares every 64th character
 * of a text with every other 64th one.
 */
function quadraticReference(text: string): number {
  let matches = 0;
  for (let i = 0; i < text.length; i += 64) {
    for (let j = 0; j < text.length; j += 64) {
      if (text.charCodeAt(i) === text.charCodeAt(j)) {
        matches += 1;
      }
    }
  }
  return matches;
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
    // The measure must tell a quadratic routine from a linear one on this
    // machine, under its current load, or its verdict on the scan means
    // nothing.
    expect(
      someGrowth(
        (size) => {
          const text = "a".repeat(size);
          return () => quadraticReference(text);
        },
        (exponent) => exponent >= GROWTH_THRESHOLD,
      ),
    ).toBe(true);
    for (const generate of generators) {
      expect(
        someGrowth(
          (size) => {
            const text = generate(size);
            return () => scanText(text, unbounded, TAGS);
          },
          (exponent) => exponent < GROWTH_THRESHOLD,
        ),
      ).toBe(true);
    }
  }, 120_000);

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

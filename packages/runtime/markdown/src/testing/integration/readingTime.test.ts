import { describe, expect, inject, it } from "vitest";
import { DEFAULT_LIMITS } from "../../lib/limits/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";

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

/** Build a text from numbered pieces until it is about `size` long. */
function number(piece: (index: number) => string, size: number): string {
  let text = "";
  for (let index = 0; text.length < size; index += 1) {
    text += piece(index);
  }
  return text;
}

/** A run of nested emphasis, about `size` characters. */
const emphasisBomb = (size: number) => nest("*", "a", "*", size);

/**
 * The structures that take time growing faster than the text in some
 * Markdown parsers, each as a generator of a text about `size` characters
 * long: the families a reviewer and a structured fuzz found slow in the
 * reader this package used before, and the ones its scan refused.
 */
const families: readonly (readonly [string, (size: number) => string])[] = [
  [
    "an ordinary document",
    (size) =>
      number(
        (index) =>
          `## Section ${index}\n\nSome *prose* with **bold**, \`code\`, a [link](https://ubuntu.com) and www.example.com. Inline <Icon icon="star-a" /> and <Link href="/docs">docs</Link>.\n\n- item one\n- [ ] item two\n\n<Callout title="Note">\n\nBody *em*[^${index}].\n\n</Callout>\n\n[^${index}]: A note.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n`,
        size,
      ),
  ],
  [
    "lazy continuation lines in a quote",
    (size) => `> a\n${repeat("b\n", size)}`,
  ],
  [
    "lazy continuation lines under 15 nested quotes",
    (size) => `${">".repeat(15)} a\n${repeat("b\n", size)}`,
  ],
  [
    "lazy continuation lines in a list item",
    (size) => `- a\n${repeat("b\n", size)}`,
  ],
  [
    "a fence with a backtick in its info, then nested emphasis",
    (size) => `\`\`\`x\`\n${emphasisBomb(size)}`,
  ],
  [
    "a fence in a list item, then nested emphasis",
    (size) => `- a\n\n  \`\`\`\nb\n${emphasisBomb(size)}`,
  ],
  ["nested emphasis *", emphasisBomb],
  ["nested emphasis _", (size) => nest("_", "a", "_", size)],
  ["nested emphasis *_", (size) => nest("*_", "a", "_*", size)],
  ["emphasis chain *a", (size) => repeat("*a", size)],
  ["emphasis chain a**", (size) => repeat("a**", size)],
  ["strikethrough chain ~a", (size) => repeat("~~a", size)],
  ["nested link labels", (size) => nest("[", "a", "](b)", size)],
  ["nested images", (size) => nest("![", "a", "](b)", size)],
  ["a run of [", (size) => repeat("[", size)],
  ["a run of [a", (size) => repeat("[a", size)],
  [
    "a backtick ladder",
    (size) => number((index) => `${"`".repeat(index + 1)}a`, size),
  ],
  ["nested quotes", (size) => `${repeat("> ", size)}a`],
  ["chained list markers", (size) => `${repeat("- ", size)}a`],
  ["chained ordered markers", (size) => `${repeat("1. ", size)}a`],
  [
    "indented nested lists",
    (size) => number((index) => `${"  ".repeat(index % 200)}- x\n`, size),
  ],
  ["repeated list items", (size) => repeat("- a\n", size)],
  ["repeated loose list items", (size) => repeat("- a\n\n", size)],
  ["repeated task items", (size) => repeat("- [ ] a\n", size)],
  ["backslash hard breaks", (size) => repeat("a\\\n", size)],
  ["two-space hard breaks", (size) => repeat("a  \n", size)],
  [
    "hard breaks in an ordered list",
    (size) => `1. ${repeat("a\\\n   ", size)}`,
  ],
  ["table rows", (size) => `|a|\n|-|\n${repeat("|a|\n", size)}`],
  [
    "a wide table",
    (size) => `${repeat("|a", size / 2)}|\n${repeat("|-", size / 2)}|\n|x|\n`,
  ],
  [
    "link references in a table cell",
    (size) => `|a|\n|-|\n|${repeat("](b)", size)}|\n`,
  ],
  [
    "footnotes",
    (size) => number((index) => `x[^${index}]\n\n[^${index}]: y\n\n`, size),
  ],
  ["footnote references", (size) => `${repeat("[^a] ", size)}\n\n[^a]: y`],
  [
    "footnotes defined after their references",
    (size) =>
      `${number((index) => `[^${index}] `, size / 2)}\n\n${number((index) => `[^${index}]: x\n`, size / 2)}`,
  ],
  ["setext headings", (size) => repeat("a\n=\n", size)],
  ["setext headings, separated", (size) => repeat("a\n=\n\n", size)],
  ["CRLF setext headings", (size) => repeat("a\r\n=\r\n", size)],
  ["CRLF setext headings, separated", (size) => repeat("a\r\n=\r\n\r\n", size)],
  ["the same heading", (size) => repeat("# a\n\n", size)],
  ["separate quotes", (size) => repeat("> a\n\n", size)],
  ["admonitions", (size) => repeat("> [!NOTE]\n> a\n\n", size)],
  ["paragraph lines", (size) => repeat("a\n", size)],
  [
    "HTML comments in a table cell",
    (size) => `|a|\n|-|\n|${repeat("<!-- ", size)}|\n`,
  ],
  ["www. bait", (size) => repeat("www.", size)],
  ["www. with underscores", (size) => `www.${repeat("a_.", size)}`],
  ["quoted www. with underscores", (size) => repeat('"www.a_.', size)],
  ["e-mail bait", (size) => `${repeat("a.", size)}a@b.c1`],
  ["a URL with a long trail", (size) => `www.a.example/${"!".repeat(size)}x`],
  ["entities", (size) => repeat("&amp;", size)],
  ["unclosed tags", (size) => repeat("<Link ", size)],
  ["unclosed spreads", (size) => repeat("<Link {", size)],
  ["unclosed quotes", (size) => repeat("<Link x='", size)],
  [
    "nested inline tags",
    (size) => nest('<Link href="/">', "x", "</Link>", size),
  ],
  ["link reference definitions", (size) => repeat("[a]: /u\n", size)],
  ["definitions with an unclosed title", (size) => repeat("[a]: /u '\n", size)],
  ["definitions with titles", (size) => repeat('[a]: /u "t"\n', size)],
  ["definitions between list items", (size) => repeat("[a]: /u\n- x\n", size)],
  ["definitions between quotes", (size) => repeat("[a]: /u\n> x\n", size)],
  ["definitions over empty items", (size) => repeat("[r]:\n*\n", size)],
  ["definitions over underlines", (size) => repeat("[r]:\n-\n", size)],
  ["unclosed links", (size) => repeat("[](", size)],
  ["unclosed links in images", (size) => repeat("![[](", size)],
  ["unclosed angle destinations", (size) => repeat("[a](<", size)],
  ["destinations with no space", (size) => repeat("[a](b", size)],
  ["angle destinations opening again", (size) => repeat("[a](<b<", size)],
  ["escaped destinations", (size) => repeat("[a](\\\t", size)],
  ["tables over quote lines", (size) => repeat("> a|b\n-|-\n", size)],
  ["tables with no pipe in the delimiter", (size) => repeat("a|b\n--\n", size)],
  [
    "quote lines indented as code",
    (size) => `> a\n${repeat("    > b\n", size)}`,
  ],
  [
    "quotes then indented quote lines",
    (size) => repeat("> a\n    > b\n", size),
  ],
  [
    "nested quotes then indented quote lines",
    (size) => repeat(">>>> a\n    > b\n", size),
  ],
  ["lines of spaces", (size) => repeat("  \n", size)],
  ["headings over delimiter rows", (size) => repeat("# a|b\n-|-\n", size)],
  [
    "table rows then lone tags",
    (size) => `|a|\n|-|\n${repeat("|b|\n<b>\n", size)}`,
  ],
  ["tables ended by lone tags", (size) => repeat("|a|\n|-|\n<b>\n\n", size)],
  ["single tildes", (size) => repeat("~a", size)],
  ["unclosed single tildes", (size) => repeat("~a ", size)],
  ["single and double tildes", (size) => repeat("~a~~", size)],
  ["e-mail domains with an empty part", (size) => repeat("a@.", size)],
  [
    "nested flow tags",
    (size) => nest('<Callout title="a">\n\n', "x\n\n", "</Callout>\n\n", size),
  ],
];

declare module "vitest" {
  interface ProvidedContext {
    /** Whether coverage instruments the code under test. */
    coverage: boolean;
  }
}

const TAGS = ["Callout", "Icon", "Link"];

/** How long a call takes, in milliseconds: the median of three runs. */
function medianTime(call: () => unknown): number {
  const times = Array.from({ length: 3 }, () => {
    const start = performance.now();
    call();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return times[1] as number;
}

/** The text sizes growth is measured over: 16 to 128 KiB. */
const GROWTH_SIZES = [16_384, 32_768, 65_536, 131_072];

/**
 * The growth exponent between a linear routine (1) and a quadratic one (2):
 * a measured exponent below it is linear.
 */
const GROWTH_THRESHOLD = 1.5;

/** How many times a growth is measured before a verdict. */
const GROWTH_ATTEMPTS = 3;

/**
 * Measure how a routine's time grows with its input: the least-squares
 * slope of log time over log size across `GROWTH_SIZES`. A linear routine
 * measures about 1, a quadratic one about 2.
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
 * A routine known to take quadratic time: it compares every 32nd character
 * of a text with every other 32nd one.
 */
function quadraticReference(text: string): number {
  let matches = 0;
  for (let i = 0; i < text.length; i += 32) {
    for (let j = 0; j < text.length; j += 32) {
      if (text.charCodeAt(i) === text.charCodeAt(j)) {
        matches += 1;
      }
    }
  }
  return matches;
}

describe("the time reading takes", () => {
  /**
   * The bound on reading 64 KiB of any family: two seconds, or 30 times
   * as long as reading 64 KiB of an ordinary document takes now, whichever
   * is longer, so a machine loaded by other work does not fail the test
   * while a slow family, hundreds of times slower, still does.
   */
  const bound = () => {
    const ordinary = (families[0] as (typeof families)[number])[1](
      DEFAULT_LIMITS.maxLength,
    ).slice(0, DEFAULT_LIMITS.maxLength);
    readMarkdown(ordinary, { tags: TAGS });
    return Math.max(
      2_000,
      30 * medianTime(() => readMarkdown(ordinary, { tags: TAGS })),
    );
  };

  it.each(families)(
    "reads %s at 64 KiB in bounded time",
    (_name, generate) => {
      const text = generate(DEFAULT_LIMITS.maxLength).slice(
        0,
        DEFAULT_LIMITS.maxLength,
      );
      readMarkdown(text, { tags: TAGS });

      // About 0.1 s on an idle machine.
      expect(medianTime(() => readMarkdown(text, { tags: TAGS }))).toBeLessThan(
        bound(),
      );
    },
    60_000,
  );

  // Coverage instruments every branch, which slows some families more than
  // others under load, so growth is measured only on runs without it.
  it.skipIf(inject("coverage"))(
    "grows linearly with the text in every family",
    () => {
      const limits = { maxLength: Number.POSITIVE_INFINITY };
      // The measure must tell a quadratic routine from a linear one on this
      // machine, under its current load, or its verdict means nothing.
      expect(
        someGrowth(
          (size) => {
            const text = "a".repeat(size);
            return () => quadraticReference(text);
          },
          (exponent) => exponent >= GROWTH_THRESHOLD,
        ),
      ).toBe(true);
      const superlinear = families.filter(
        ([, generate]) =>
          !someGrowth(
            (size) => {
              const text = generate(size).slice(0, size);
              return () => readMarkdown(text, { tags: TAGS, limits });
            },
            (exponent) => exponent < GROWTH_THRESHOLD,
          ),
      );
      expect(superlinear.map(([name]) => name)).toEqual([]);
    },
    300_000,
  );
});

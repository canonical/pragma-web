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

/** The two sizes growth is compared at: 8 and 64 KiB, eight times apart. */
const SMALL = 8_192;
const LARGE = DEFAULT_LIMITS.maxLength;

/**
 * The most a family's time may grow from `SMALL` to `LARGE`: halfway, on a
 * log scale, between linear growth (8 times) and quadratic growth (64
 * times), so about 22.6 times.
 */
const GROWTH_LIMIT = Math.sqrt(8 * 64);

/**
 * Below this many milliseconds at `LARGE`, a family is never judged on its
 * growth: its times are mostly noise, and nothing that fast can be slow
 * enough to matter, however it grows. At `SMALL`, a time is counted as at
 * least what linear growth would give at the floor, so a family that reads
 * a small text in a fraction of a millisecond is not judged on a ratio a
 * single preempted run at `LARGE` can inflate.
 */
const GROWTH_FLOOR = 20;

/**
 * How long a call takes, in milliseconds: the least of `runs` runs. Load on
 * the machine only ever adds time, so the least is the run least disturbed.
 */
function leastTime(call: () => unknown, runs: number): number {
  let least = Number.POSITIVE_INFINITY;
  for (let run = 0; run < runs; run += 1) {
    const start = performance.now();
    call();
    least = Math.min(least, performance.now() - start);
  }
  return least;
}

/**
 * Measure a routine at `SMALL` and `LARGE`, after one run of each so the
 * engine has compiled it: the least time at each size, over `runs` runs.
 */
function measure(prepare: (size: number) => () => unknown, runs: number) {
  const small = prepare(SMALL);
  const large = prepare(LARGE);
  small();
  large();
  return { small: leastTime(small, runs), large: leastTime(large, runs) };
}

/**
 * Tell whether a routine's time grows faster than linearly: more than
 * `GROWTH_LIMIT` times from `SMALL` to `LARGE`, over at least
 * `GROWTH_FLOOR` milliseconds at `LARGE`, measured again with more runs
 * before the verdict, so one disturbed measure cannot give it.
 */
function growsTooFast(
  prepare: (size: number) => () => unknown,
  first = measure(prepare, 3),
): boolean {
  const tooFast = ({ small, large }: { small: number; large: number }) =>
    large >= GROWTH_FLOOR &&
    large / Math.max(small, GROWTH_FLOOR / 8) > GROWTH_LIMIT;
  return tooFast(first) && tooFast(measure(prepare, 9));
}

/**
 * A routine known to take quadratic time: it compares every 16th character
 * of a text with every other 16th one, a few milliseconds at the small size
 * and a few hundred at the large one, so a preempted run cannot hide it.
 */
function quadraticReference(text: string): number {
  let matches = 0;
  for (let i = 0; i < text.length; i += 16) {
    for (let j = 0; j < text.length; j += 16) {
      if (text.charCodeAt(i) === text.charCodeAt(j)) {
        matches += 1;
      }
    }
  }
  return matches;
}

/**
 * A routine known to take linear time, tens of milliseconds at the large
 * size, past the floor, so the measure judges it.
 */
function linearReference(text: string): number {
  let matches = 0;
  for (let round = 0; round < 512; round += 1) {
    for (let i = 0; i < text.length; i += 1) {
      matches += text.charCodeAt(i) === 97 ? 1 : 0;
    }
  }
  return matches;
}

describe("the time reading takes", () => {
  it("tells a quadratic routine from a linear one on this machine", () => {
    // A check of the measure itself, so its verdicts on the families mean
    // something here: each verdict needs one of three measures to show it,
    // since a preempted run of a few milliseconds can blur any one.
    const quadratic = (size: number) => {
      const text = "a".repeat(size * 4);
      return () => quadraticReference(text);
    };
    const linear = (size: number) => {
      const text = "a".repeat(size);
      return () => linearReference(text);
    };
    const attempts = [0, 1, 2];

    expect(attempts.some(() => growsTooFast(quadratic))).toBe(true);
    expect(attempts.some(() => !growsTooFast(linear))).toBe(true);
  }, 60_000);

  /**
   * The bound on reading 64 KiB of any family: two seconds, or 30 times as
   * long as reading 64 KiB of an ordinary document takes now, whichever is
   * longer, so a loaded machine does not fail the test while a slow family,
   * hundreds of times slower, still does.
   */
  const ordinary = (families[0] as (typeof families)[number])[1](LARGE).slice(
    0,
    LARGE,
  );
  readMarkdown(ordinary, { tags: TAGS });
  const bound = Math.max(
    2_000,
    30 * leastTime(() => readMarkdown(ordinary, { tags: TAGS }), 3),
  );
  const limits = { maxLength: Number.POSITIVE_INFINITY };

  it.each(families)(
    "reads %s at 64 KiB in bounded time, growing linearly",
    (_name, generate) => {
      const prepare = (size: number) => {
        const text = generate(size).slice(0, size);
        return () => readMarkdown(text, { tags: TAGS, limits });
      };
      const first = measure(prepare, 3);

      // About 0.1 s at most on an idle machine.
      expect(first.large).toBeLessThan(bound);
      // Coverage instruments every branch and slows families unevenly, so
      // growth is judged only on runs without it.
      if (!inject("coverage")) {
        expect(growsTooFast(prepare, first)).toBe(false);
      }
    },
    60_000,
  );
});

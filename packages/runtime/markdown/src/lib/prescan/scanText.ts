import type { MarkdownLimits } from "../limits/types.js";
import type { MarkdownError } from "../readMarkdown/types.js";
import {
  BLANK_LINE,
  CAPITAL,
  FENCE_ONLY,
  FENCE_OPENING,
  LIST_MARKER,
  PUNCTUATION,
  SETEXT_UNDERLINE,
  THEMATIC_BREAK_CHARACTERS,
} from "./constants.js";
import type { ScanFinding, ScanOptions, ScanState } from "./types.js";

/** Describe a limit a text went past. */
function exceeds(what: string, limit: number, column: number): ScanFinding {
  return { message: `${what} (the limit is ${limit})`, column };
}

/** Tell whether a character is whitespace, or the edge of the line. */
function isSpace(character: string | undefined): boolean {
  return (
    character === undefined ||
    character === " " ||
    character === "\t" ||
    character === "\n"
  );
}

/** Tell whether a character is punctuation for emphasis. */
function isPunctuation(character: string | undefined): boolean {
  return character !== undefined && PUNCTUATION.test(character);
}

/**
 * Track code fences. Return `true` when the line opens, closes or sits in a
 * fenced block, whose content is not Markdown and is not counted.
 */
function trackFence(state: ScanState, text: string): boolean {
  const opening = FENCE_OPENING.exec(text)?.[1];
  if (state.fence !== undefined) {
    if (
      opening !== undefined &&
      opening[0] === state.fence[0] &&
      opening.length >= state.fence.length &&
      FENCE_ONLY.test(text)
    ) {
      state.fence = undefined;
    }
    return true;
  }
  if (opening !== undefined) {
    state.fence = opening;
    return true;
  }
  return false;
}

/**
 * Tell whether a line is a thematic break: three or more of the same `-`,
 * `*` or `_`, with only spaces or tabs around and between them. Checked by
 * hand, since the equivalent regular expression backtracks for a time
 * growing with the square of a long line.
 */
function isThematicBreak(text: string): boolean {
  let marker: string | undefined;
  let count = 0;
  for (const character of text) {
    if (character === " " || character === "\t") {
      continue;
    }
    if (
      !THEMATIC_BREAK_CHARACTERS.has(character) ||
      (marker !== undefined && character !== marker)
    ) {
      return false;
    }
    marker = character;
    count += 1;
  }
  return count >= 3;
}

/** Forget what one paragraph counted, at a blank line. */
function endParagraph(state: ScanState): void {
  state.bracketDepth = 0;
  state.emphasisRuns = 0;
  state.previousIsText = false;
  state.previousIsQuote = false;
}

/**
 * Read the container prefix of a line: its `>` markers, its list markers,
 * and the indentation around them, up to where its content starts.
 */
function readContainers(text: string, thematic: boolean) {
  let index = 0;
  let quotes = 0;
  let markers = 0;
  let indent = 0;
  for (;;) {
    while (text[index] === " " || text[index] === "\t") {
      indent += text[index] === "\t" ? 4 : 1;
      index += 1;
    }
    if (text[index] === ">") {
      quotes += 1;
      index += 1;
      continue;
    }
    const marker = thematic
      ? null
      : LIST_MARKER.exec(text.slice(index, index + 12));
    if (marker === null) {
      return { quotes, markers, indent, contentStart: index };
    }
    markers += 1;
    index += marker[0].length;
  }
}

/**
 * Check a line's containers: how deep its quotes and lists nest, and whether
 * it starts a new blockquote. Indentation counts toward list depth only on a
 * line with a list marker, since a paragraph's continuation lines may be
 * indented too.
 */
function checkContainers(
  state: ScanState,
  containers: ReturnType<typeof readContainers>,
  limits: MarkdownLimits,
): ScanFinding | undefined {
  const { quotes, markers, indent } = containers;
  if (quotes > limits.maxQuoteDepth) {
    return exceeds("Blockquotes nest too deep", limits.maxQuoteDepth, 1);
  }
  if (quotes > 0 && !state.previousIsQuote) {
    state.blockquotes += 1;
    if (state.blockquotes > limits.maxBlockquotes) {
      return exceeds("Too many separate blockquotes", limits.maxBlockquotes, 1);
    }
  }
  state.previousIsQuote = quotes > 0;
  const listDepth = markers > 0 ? markers + Math.floor(indent / 2) : 0;
  if (listDepth > limits.maxListDepth) {
    return exceeds("Lists nest too deep", limits.maxListDepth, 1);
  }
  return undefined;
}

/**
 * Find the inline code spans of a line in one pass: map where each span's
 * opening backticks start to where its closing backticks end. A run of
 * backticks opens a span closed by the next run of the same length.
 */
function findCodeSpans(text: string): Map<number, number> {
  const runs: { start: number; end: number }[] = [];
  for (let index = text.indexOf("`"); index !== -1; ) {
    let end = index;
    while (text[end] === "`") {
      end += 1;
    }
    runs.push({ start: index, end });
    index = text.indexOf("`", end);
  }
  const nextOfSameLength: (number | undefined)[] = [];
  const nearest = new Map<number, number>();
  for (let run = runs.length - 1; run >= 0; run -= 1) {
    const { start, end } = runs[run] as { start: number; end: number };
    nextOfSameLength[run] = nearest.get(end - start);
    nearest.set(end - start, run);
  }
  const spans = new Map<number, number>();
  for (let run = 0; run < runs.length; run += 1) {
    const closing = nextOfSameLength[run];
    if (closing !== undefined) {
      spans.set(
        (runs[run] as { start: number }).start,
        (runs[closing] as { end: number }).end,
      );
      run = closing;
    }
  }
  return spans;
}

/**
 * Check a run of `*`, `_` or `~` starting at `start`: its length, and, if it
 * can open or close emphasis by CommonMark's flanking rules (an intraword
 * `_` cannot), the paragraph's count of such runs. Return where the run ends.
 */
function checkDelimiterRun(
  state: ScanState,
  text: string,
  start: number,
  limits: MarkdownLimits,
): { end: number; finding?: ScanFinding } {
  const character = text[start];
  let end = start;
  while (text[end] === character) {
    end += 1;
  }
  if (end - start > limits.maxDelimiterRun) {
    return {
      end,
      finding: exceeds(
        "A run of emphasis markers is too long",
        limits.maxDelimiterRun,
        start + 1,
      ),
    };
  }
  const before = text[start - 1];
  const after = text[end];
  const leftFlanking =
    !isSpace(after) &&
    (!isPunctuation(after) || isSpace(before) || isPunctuation(before));
  const rightFlanking =
    !isSpace(before) &&
    (!isPunctuation(before) || isSpace(after) || isPunctuation(after));
  const canOpen =
    character === "_"
      ? leftFlanking && (!rightFlanking || isPunctuation(before))
      : leftFlanking;
  const canClose =
    character === "_"
      ? rightFlanking && (!leftFlanking || isPunctuation(after))
      : rightFlanking;
  if (canOpen || canClose) {
    state.emphasisRuns += 1;
    if (state.emphasisRuns > limits.maxEmphasisRuns) {
      return {
        end,
        finding: exceeds(
          "Too many emphasis markers in one paragraph",
          limits.maxEmphasisRuns,
          start + 1,
        ),
      };
    }
  }
  return { end };
}

/**
 * Check a tag starting at `start`, `<Name …>` or `</Name>`: how deep open
 * tags nest. Return where the scan continues.
 */
function checkTag(
  state: ScanState,
  text: string,
  start: number,
  limits: MarkdownLimits,
  closeAfter: (index: number) => number,
): { end: number; finding?: ScanFinding } {
  if (text[start + 1] === "/" && CAPITAL.test(text[start + 2] ?? "")) {
    state.tagDepth = Math.max(0, state.tagDepth - 1);
    return { end: start + 2 };
  }
  if (!CAPITAL.test(text[start + 1] ?? "")) {
    return { end: start + 1 };
  }
  const close = closeAfter(start);
  if (close === -1 || text[close - 1] !== "/") {
    state.tagDepth += 1;
    if (state.tagDepth > limits.maxTagDepth) {
      return {
        end: start + 1,
        finding: exceeds("Tags nest too deep", limits.maxTagDepth, start + 1),
      };
    }
  }
  return { end: close === -1 ? start + 1 : close + 1 };
}

/**
 * Check the inline content of a line, from `start`: emphasis runs, bracket
 * nesting, footnote references and, with tags, tag nesting. Escaped
 * characters and code spans are skipped. Only matched `]` count toward
 * bracket depth, so a stray `[` in prose does not.
 */
function checkInline(
  state: ScanState,
  text: string,
  start: number,
  limits: MarkdownLimits,
  { tags, thematic }: ScanOptions & { thematic: boolean },
): ScanFinding | undefined {
  const codeSpans = findCodeSpans(text);
  // The next `>` at or after an index, found again only once the scan has
  // passed it, so a line of tags that never close is still scanned once.
  let nextClose = -2;
  const closeAfter = (from: number): number => {
    if (nextClose !== -1 && nextClose < from) {
      nextClose = text.indexOf(">", from);
    }
    return nextClose;
  };
  let index = start;
  while (index < text.length) {
    const character = text[index];
    const spanEnd = codeSpans.get(index);
    if (character === "\\") {
      index += 2;
    } else if (spanEnd !== undefined) {
      index = spanEnd;
    } else if (character === "`") {
      while (text[index] === "`") {
        index += 1;
      }
    } else if (
      !thematic &&
      (character === "*" || character === "_" || character === "~")
    ) {
      const { end, finding } = checkDelimiterRun(state, text, index, limits);
      if (finding !== undefined) {
        return finding;
      }
      index = end;
    } else if (character === "[") {
      if (text[index + 1] === "^") {
        state.footnotes += 1;
      }
      state.bracketDepth += 1;
      index += 1;
    } else if (character === "]") {
      if (state.bracketDepth > limits.maxBracketDepth) {
        return exceeds(
          "Brackets nest too deep",
          limits.maxBracketDepth,
          index + 1,
        );
      }
      state.bracketDepth = Math.max(0, state.bracketDepth - 1);
      index += 1;
    } else if (tags && character === "<") {
      const { end, finding } = checkTag(state, text, index, limits, closeAfter);
      if (finding !== undefined) {
        return finding;
      }
      index = end;
    } else {
      index += 1;
    }
  }
  return undefined;
}

/** Check one line of the text, outside fenced code. */
function checkLine(
  state: ScanState,
  text: string,
  limits: MarkdownLimits,
  options: ScanOptions,
): ScanFinding | undefined {
  if (BLANK_LINE.test(text)) {
    endParagraph(state);
    return undefined;
  }
  if (state.previousIsText && SETEXT_UNDERLINE.test(text)) {
    state.previousIsText = false;
    state.setextHeadings += 1;
    return state.setextHeadings > limits.maxSetextHeadings
      ? exceeds("Too many underlined headings", limits.maxSetextHeadings, 1)
      : undefined;
  }
  state.previousIsText = true;
  const thematic = isThematicBreak(text);
  const containers = readContainers(text, thematic);
  return (
    checkContainers(state, containers, limits) ??
    checkInline(state, text, containers.contentStart, limits, {
      ...options,
      thematic,
    })
  );
}

/**
 * Scan a text in linear time, before it is parsed, for the structures that
 * make the Markdown parser take time growing faster than the text, and
 * return the first limit it goes past, at its line and column, or
 * `undefined`.
 *
 * The scan is cheap (about 1.5 ms for 200 KB) and covers the slow patterns
 * that are known; it is not a proof that no other slow input exists.
 */
export default function scanText(
  source: string,
  limits: MarkdownLimits,
  options: ScanOptions,
): MarkdownError | undefined {
  if (source.length > limits.maxLength) {
    return {
      line: 1,
      column: 1,
      message: `The text is too long: ${source.length} characters (the limit is ${limits.maxLength})`,
    };
  }
  const state: ScanState = {
    line: 1,
    fence: undefined,
    previousIsText: false,
    previousIsQuote: false,
    bracketDepth: 0,
    emphasisRuns: 0,
    tagDepth: 0,
    footnotes: 0,
    setextHeadings: 0,
    blockquotes: 0,
  };
  for (let start = 0; start <= source.length; state.line += 1) {
    const newline = source.indexOf("\n", start);
    const end = newline === -1 ? source.length : newline;
    const text = source.slice(start, end);
    const finding = trackFence(state, text)
      ? undefined
      : checkLine(state, text, limits, options);
    if (finding !== undefined) {
      return { line: state.line, ...finding };
    }
    if (state.footnotes > limits.maxFootnotes) {
      return {
        line: state.line,
        column: 1,
        message: `Too many footnote references (the limit is ${limits.maxFootnotes})`,
      };
    }
    start = end + 1;
  }
  return undefined;
}

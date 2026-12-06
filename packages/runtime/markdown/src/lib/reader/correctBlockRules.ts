import type { MarkdownIt, StateBlock } from "markdown-it";

/** A block rule of markdown-it. */
type BlockRule = (
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
) => boolean;

/**
 * Matches a line that opens another block, after its indentation: a quote,
 * a list item, a heading or a fence. A table's header line may not.
 */
const BLOCK_START =
  /^(?:>|[-+*](?:[ \t]|$)|\d{1,9}[.)](?:[ \t]|$)|#{1,6}(?:[ \t]|$)|`{3}|~{3})/;

/**
 * Matches a line holding only an HTML tag, opening or closing (CommonMark
 * 4.6, start condition 7), which ends a table though it cannot end a
 * paragraph.
 */
const LONE_TAG = /^<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^<>]*)?\/?>[ \t]*$/;

/** Replace one of a parser's block rules, keeping the rules it may end. */
function wrapBlockRule(
  parser: MarkdownIt,
  name: string,
  wrap: (rule: BlockRule) => BlockRule,
): void {
  const { ruler } = parser.block;
  const entry = ruler.__rules__[ruler.__find__(name)] as {
    readonly fn: BlockRule;
    readonly alt: string[];
  };
  ruler.at(name, wrap(entry.fn), { alt: entry.alt });
}

/** The text of a line of the state, after its indentation. */
function lineText(state: StateBlock, line: number): string {
  return state.src.slice(
    state.bMarks[line] + state.tShift[line],
    state.eMarks[line],
  );
}

/**
 * Where a destination markdown-it read from `start` to `end` must end
 * instead, or `-1` when it may stand: at a line ending, and, unless it is
 * in angle brackets, at a space, tab or control character a backslash let
 * markdown-it carry it over (CommonMark 6.3). It looks only at what
 * markdown-it read.
 */
function findEndInside(text: string, start: number, end: number): number {
  const angled = text.charCodeAt(start) === 60;
  for (let at = start; at < end; at += 1) {
    const code = text.charCodeAt(at);
    if (code === 10 || (!angled && (code <= 32 || code === 127))) {
      return at;
    }
  }
  return -1;
}

/** Tell whether a quote's line holds nothing after its `>`. */
function isEmptyAfterMarker(state: StateBlock, line: number): boolean {
  let at = state.bMarks[line] + state.tShift[line] + 1;
  while (
    at < state.eMarks[line] &&
    state.md.utils.isSpace(state.src.charCodeAt(at))
  ) {
    at += 1;
  }
  return at >= state.eMarks[line];
}

/**
 * Correct four of markdown-it's block rules where they read otherwise than
 * the CommonMark and GFM specifications, each with the least it takes:
 *
 * - a table's header line may not open a block quote or a list item, which
 *   a table rule run first would read as a cell (`> a|b` over `-|-` is a
 *   quote, as GFM reads it, not a table with the cell `> a`), nor a
 *   heading or a fence; its delimiter row holds a pipe (`|-` over `--` is a
 *   heading, as GitHub reads it); and a line holding only a tag ends it;
 * - a line indented four columns or more past its container is not a block
 *   quote's continuation, even when it starts with `>` (`> a` then
 *   `\t> b` is one paragraph, `a` and `> b`, CommonMark 5.1);
 * - while a link reference definition reads its lines, a list item ends it
 *   only where it could end a paragraph, so `[r]:` over `*` defines `r`
 *   (an empty item, or an ordered one that does not start at 1, cannot
 *   interrupt a paragraph, CommonMark 5.2 and 4.7);
 * - a link destination ends at its line's end, and one not in angle
 *   brackets at a space, tab or control character, even after a
 *   backslash (CommonMark 6.3): markdown-it's reading is checked, and read
 *   again shorter when it went too far.
 */
export default function correctBlockRules(parser: MarkdownIt): void {
  wrapBlockRule(
    parser,
    "table",
    (table) => (state, startLine, endLine, silent) =>
      startLine + 1 < endLine &&
      !BLOCK_START.test(lineText(state, startLine)) &&
      lineText(state, startLine + 1).includes("|") &&
      table(state, startLine, endLine, silent),
  );

  // A rule that only ends a table: at a line holding only a tag (GFM 4.10:
  // another block begins), where markdown-it would read a row.
  parser.block.ruler.before(
    "table",
    "table_end",
    (state, startLine, _endLine, silent) =>
      silent &&
      state.parentType === ("table" as typeof state.parentType) &&
      LONE_TAG.test(lineText(state, startLine)),
    // markdown-it ends a table's body with the rules that end a quote's.
    { alt: ["blockquote"] },
  );

  // The lines being read as lazy lines, though they start with `>`: no
  // block quote starts there, as none would have in a paragraph.
  const lazy = new Set<number>();
  wrapBlockRule(
    parser,
    "blockquote",
    (blockquote) => (state, startLine, endLine, silent) => {
      if (lazy.has(startLine) || !blockquote(state, startLine, endLine, true)) {
        return false;
      }
      if (silent) {
        return true;
      }
      // A line markdown-it would take as a continuation, though it is
      // indented as code, is marked as markdown-it marks a lazy line. The
      // lines are looked at as markdown-it's own rule does, up to where the
      // quote ends, so this adds no more than that rule's own time.
      const terminators = state.md.block.ruler.getRules("blockquote");
      const marked: [number, number][] = [];
      let emptyAbove = isEmptyAfterMarker(state, startLine);
      for (
        let line = startLine + 1;
        line < endLine && !state.isEmpty(line);
        line += 1
      ) {
        const quoted =
          state.src.charCodeAt(state.bMarks[line] + state.tShift[line]) === 62;
        if (quoted && state.sCount[line] - state.blkIndent >= 4) {
          marked.push([line, state.sCount[line]]);
          state.sCount[line] = -1;
          lazy.add(line);
          if (emptyAbove) {
            break;
          }
        } else if (quoted && state.sCount[line] >= state.blkIndent) {
          emptyAbove = isEmptyAfterMarker(state, line);
        } else if (
          emptyAbove ||
          terminators.some((rule) => rule(state, line, endLine, true))
        ) {
          break;
        }
      }
      const read = blockquote(state, startLine, endLine, silent);
      for (const [line, count] of marked) {
        state.sCount[line] = count;
        lazy.delete(line);
      }
      return read;
    },
  );

  wrapBlockRule(
    parser,
    "list",
    (list) => (state, startLine, endLine, silent) => {
      // A lone `-` is also a heading's underline, which ends the lines.
      if (
        !(silent && state.parentType === "reference") ||
        /^-[ \t]*$/.test(lineText(state, startLine))
      ) {
        return list(state, startLine, endLine, silent);
      }
      state.parentType = "paragraph";
      const ends = list(state, startLine, endLine, silent);
      state.parentType = "reference";
      return ends;
    },
  );

  // markdown-it reads the destination first, so the scan stops where its
  // own does; only a destination it carried too far is read again, shorter.
  const { parseLinkDestination } = parser.helpers;
  parser.helpers.parseLinkDestination = (text, start, max) => {
    const read = parseLinkDestination(text, start, max);
    const end = read.ok ? findEndInside(text, start, read.pos) : -1;
    return end === -1 ? read : parseLinkDestination(text, start, end);
  };
}

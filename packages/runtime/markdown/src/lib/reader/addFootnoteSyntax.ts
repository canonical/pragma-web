import type { MarkdownIt, StateBlock, StateInline } from "markdown-it";
import { MAX_FOOTNOTE_LABEL } from "./constants.js";
import normalizeLabel from "./normalizeLabel.js";

/** The kinds of token footnotes become. */
export const FOOTNOTE_OPEN = "footnote_definition_open";
export const FOOTNOTE_CLOSE = "footnote_definition_close";
export const FOOTNOTE_REFERENCE = "footnote_reference";

/** The labels the text defines, kept on the parser's environment. */
type FootnoteEnvironment = { footnotes?: Set<string> };

/**
 * Read a footnote label from `start`, just after `[^`, up to its `]`, as GFM
 * reads it: no whitespace, no `[`, at most `MAX_FOOTNOTE_LABEL` characters,
 * a backslash escaping `[`, `\` or `]`, and something besides whitespace.
 * Return where the `]` is, or `-1` when there is no label.
 */
function findLabelEnd(text: string, start: number, end: number): number {
  let at = start;
  while (at < end && at - start <= MAX_FOOTNOTE_LABEL) {
    const character = text.charCodeAt(at);
    if (character === 93) {
      return at > start ? at : -1;
    }
    if (character === 91 || character === 32 || character === 9) {
      return -1;
    }
    if (character === 10 || character === 13) {
      return -1;
    }
    if (character === 92) {
      const next = text.charCodeAt(at + 1);
      at += next === 91 || next === 92 || next === 93 ? 2 : 1;
    } else {
      at += 1;
    }
  }
  return -1;
}

/**
 * Read a footnote definition, `[^label]: content`, as a container like a
 * list item: its first line after the colon, then lines indented by four
 * columns, blank lines, and the lazy lines of a paragraph. It may interrupt
 * a paragraph, in a quote too. Its label is added to the labels the text defines.
 */
function readDefinition(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
): boolean {
  const start = state.bMarks[startLine] + state.tShift[startLine];
  const max = state.eMarks[startLine];
  if (
    state.sCount[startLine] - state.blkIndent >= 4 ||
    state.src.charCodeAt(start) !== 91 ||
    state.src.charCodeAt(start + 1) !== 94
  ) {
    return false;
  }
  const labelEnd = findLabelEnd(state.src, start + 2, max);
  if (labelEnd === -1 || state.src.charCodeAt(labelEnd + 1) !== 58) {
    return false;
  }
  if (silent) {
    return true;
  }
  const label = normalizeLabel(state.src.slice(start + 2, labelEnd));
  const environment = state.env as FootnoteEnvironment;
  environment.footnotes ??= new Set();
  environment.footnotes.add(label);

  const open = state.push(FOOTNOTE_OPEN, "", 1);
  open.meta = { label };
  open.map = [startLine, startLine];

  const saved = {
    bMark: state.bMarks[startLine],
    tShift: state.tShift[startLine],
    sCount: state.sCount[startLine],
    parentType: state.parentType,
  };
  let at = labelEnd + 2;
  const afterColon = at;
  const initial = state.sCount[startLine] + at - start;
  let offset = initial;
  while (at < max) {
    const character = state.src.charCodeAt(at);
    if (character === 9) {
      offset += 4 - (offset % 4);
    } else if (character === 32) {
      offset += 1;
    } else {
      break;
    }
    at += 1;
  }
  state.tShift[startLine] = at - afterColon;
  state.sCount[startLine] = offset - initial;
  state.bMarks[startLine] = afterColon;
  state.blkIndent += 4;
  state.parentType = "footnote" as typeof state.parentType;
  if (state.sCount[startLine] < state.blkIndent) {
    state.sCount[startLine] += state.blkIndent;
  }
  state.md.block.tokenize(state, startLine, endLine);
  state.parentType = saved.parentType;
  state.blkIndent -= 4;
  state.tShift[startLine] = saved.tShift;
  state.sCount[startLine] = saved.sCount;
  state.bMarks[startLine] = saved.bMark;

  open.map = [startLine, state.line];
  state.push(FOOTNOTE_CLOSE, "", -1);
  return true;
}

/**
 * Read a footnote reference, `[^label]`, when the text defines that label
 * anywhere: definitions are read before any line of text is. When a link's
 * text is being measured (`silent`), the reference is left to count as
 * brackets, so a link may hold one.
 */
function readReference(state: StateInline, silent: boolean): boolean {
  const start = state.pos;
  if (
    silent ||
    state.src.charCodeAt(start) !== 91 ||
    state.src.charCodeAt(start + 1) !== 94
  ) {
    return false;
  }
  const labelEnd = findLabelEnd(state.src, start + 2, state.posMax);
  if (labelEnd === -1) {
    return false;
  }
  const label = normalizeLabel(state.src.slice(start + 2, labelEnd));
  if (!(state.env as FootnoteEnvironment).footnotes?.has(label)) {
    return false;
  }
  const token = state.push(FOOTNOTE_REFERENCE, "", 0);
  token.meta = { label };
  state.pos = labelEnd + 1;
  return true;
}

/**
 * Teach a parser GitHub-flavoured footnotes: definitions, read before link
 * reference definitions so `[^a]: b` is a footnote, and references, read
 * before links so `[^a]` stays a reference when a link could follow. Both
 * run in linear time; the reader builds the footnotes section.
 */
export default function addFootnoteSyntax(parser: MarkdownIt): void {
  parser.block.ruler.before(
    "reference",
    "footnote_definition",
    readDefinition,
    {
      // A definition ends a paragraph, a quote's lazy continuation line
      // included, as it does in GFM; a list item ends at it already.
      alt: ["paragraph", "reference", "blockquote"],
    },
  );
  parser.inline.ruler.before("link", FOOTNOTE_REFERENCE, readReference);
}

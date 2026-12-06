import type { MarkdownIt, StateBlock, StateInline } from "markdown-it";
import findBraceEnds from "./findBraceEnds.js";
import lexTag from "./lexTag.js";
import type { LexedTag, TagLexing } from "./types.js";

/** The kinds of token tags become: a line of tags, or a tag in a line. */
export const FLOW_TAG = "tag_flow";
export const TEXT_TAG = "tag_text";

/**
 * Create the lexing helpers for the texts of one parser: entity decoding,
 * and brace ends computed once per text, on first use.
 *
 * @note Keeps the brace ends of the last text lexed, so lexing the same text
 * at many offsets stays linear.
 */
function createLexing(parser: MarkdownIt): (text: string) => TagLexing {
  const decode = (value: string) =>
    parser.utils.unescapeAll(value.replace(/\\/g, "\\\\"));
  let lastText: string | undefined;
  let lastEnds: Int32Array | undefined;
  return (text) => ({
    decode,
    findBraceEnd: (offset) => {
      if (lastText !== text || lastEnds === undefined) {
        lastText = text;
        lastEnds = findBraceEnds(text);
      }
      // Indexed reads: these arrays are read once a character, where `.at()`
      // is ten times slower or more (measured on typed arrays).
      return lastEnds[offset] as number;
    },
  });
}

/**
 * Teach a parser tags, `<Callout title="Note">…</Callout>`:
 *
 * - a line that holds only tags is read as tags on their own (`tag_flow`
 *   tokens, with offsets into the whole text), and may interrupt a
 *   paragraph;
 * - a tag in a line of text is read where it stands (`tag_text`);
 * - raw HTML never claims what reads as a tag, so `<div>` is a tag, which
 *   the reader then refuses, as it refuses lower-case names.
 *
 * Comments, processing instructions and declarations stay raw HTML.
 */
export default function addTagSyntax(parser: MarkdownIt): void {
  const lexing = createLexing(parser);
  const lexAt = (text: string, offset: number): LexedTag | undefined =>
    text.charCodeAt(offset) === 60
      ? lexTag(text, offset, lexing(text))
      : undefined;

  const flow = (
    state: StateBlock,
    startLine: number,
    _endLine: number,
    silent: boolean,
  ): boolean => {
    if (state.sCount[startLine] - state.blkIndent >= 4) {
      return false;
    }
    const tags: LexedTag[] = [];
    let at = state.bMarks[startLine] + state.tShift[startLine];
    for (;;) {
      const tag = lexAt(state.src, at);
      if (tag === undefined) {
        return false;
      }
      tags.push(tag);
      at = tag.end;
      while (state.src[at] === " " || state.src[at] === "\t") {
        at += 1;
      }
      if (at >= state.src.length || state.src[at] === "\n") {
        break;
      }
      if (state.src[at] !== "<") {
        return false;
      }
    }
    let line = startLine;
    while (line < state.lineMax - 1 && state.eMarks[line] < at) {
      line += 1;
    }
    if (silent) {
      return true;
    }
    for (const tag of tags) {
      const token = state.push(FLOW_TAG, "", 0);
      token.meta = tag;
      token.map = [startLine, line + 1];
    }
    state.line = line + 1;
    return true;
  };
  parser.block.ruler.before("html_block", FLOW_TAG, flow, {
    alt: ["paragraph", "reference", "blockquote", "list"],
  });

  const html = parser.block.ruler.__rules__[
    parser.block.ruler.__find__("html_block")
  ] as (typeof parser.block.ruler.__rules__)[number];
  const readHtml = html.fn;
  parser.block.ruler.at(
    "html_block",
    (state, startLine, endLine, silent) =>
      lexAt(state.src, state.bMarks[startLine] + state.tShift[startLine]) ===
        undefined && readHtml(state, startLine, endLine, silent),
    { alt: html.alt },
  );

  parser.inline.ruler.before(
    "html_inline",
    TEXT_TAG,
    (state: StateInline, silent: boolean) => {
      const tag = lexAt(state.src, state.pos);
      if (tag === undefined) {
        return false;
      }
      if (!silent) {
        const token = state.push(TEXT_TAG, "", 0);
        token.meta = { ...tag, raw: state.src.slice(tag.start, tag.end) };
      }
      state.pos = tag.end;
      return true;
    },
  );
}

import {
  ATTRIBUTE_CHARACTER,
  NAME_CHARACTER,
  NAME_START,
  TAG_WHITESPACE,
} from "./constants.js";
import type { LexedAttribute, LexedTag, TagLexing } from "./types.js";

/** Tell whether the character at `at` matches a pattern. */
function isAt(pattern: RegExp, text: string, at: number): boolean {
  return at < text.length && pattern.test(text.charAt(at));
}

/** Skip characters matching a pattern from `at`, and return where they end. */
function skip(pattern: RegExp, text: string, at: number): number {
  let end = at;
  while (isAt(pattern, text, end)) {
    end += 1;
  }
  return end;
}

/** Read a tag's name from `at`, with `.` or `:` member parts. */
function lexName(text: string, at: number): number {
  let end = skip(NAME_CHARACTER, text, at);
  while (
    (text.charAt(end) === "." || text.charAt(end) === ":") &&
    isAt(NAME_START, text, end + 1)
  ) {
    end = skip(NAME_CHARACTER, text, end + 1);
  }
  return end;
}

/**
 * Read an attribute's value after its `=`, from `at`: a quoted string, or a
 * brace value, which no text may write. Returns the value, where it ends,
 * and its problem, or `undefined` when the text is not a tag.
 */
function lexValue(
  text: string,
  at: number,
  name: string,
  { decode, findBraceEnd }: TagLexing,
): { value: string | true; end: number; problem?: string } | undefined {
  const quote = text.charAt(at);
  if (quote === '"' || quote === "'") {
    const close = text.indexOf(quote, at + 1);
    return close === -1
      ? undefined
      : { value: decode(text.slice(at + 1, close)), end: close + 1 };
  }
  if (quote === "{") {
    const end = findBraceEnd(at);
    return end === -1
      ? undefined
      : {
          value: true,
          end,
          problem: `Attribute \`${name}\` must be a quoted string`,
        };
  }
  return undefined;
}

/**
 * Lex one tag at `start`, where the text holds `<`: a name (with `.` or `:`
 * members) or none (a fragment), then attributes that are quoted strings,
 * bare names, brace values or spreads, then `>` or `/>`, across lines if
 * need be. Return `undefined` when the text there is not a tag, which other
 * rules then read. A brace value or a spread is lexed, so the reader can
 * report it, and never kept.
 *
 * `lexing.decode` decodes the character references of a quoted value, and
 * `lexing.findBraceEnd` finds where a brace value of `text` ends.
 */
export default function lexTag(
  text: string,
  start: number,
  lexing: TagLexing,
): LexedTag | undefined {
  let at = start + 1;
  const closing = text.charAt(at) === "/";
  if (closing) {
    at += 1;
  }
  const tag = {
    start,
    name: null as string | null,
    closing,
    attributes: [] as LexedAttribute[],
    problems: [] as { message: string; offset: number }[],
  };
  if (text.charAt(at) === ">") {
    return { ...tag, end: at + 1, selfClosing: false };
  }
  if (!isAt(NAME_START, text, at)) {
    return undefined;
  }
  const nameEnd = lexName(text, at);
  tag.name = text.slice(at, nameEnd);
  at = nameEnd;
  for (;;) {
    const spaced = skip(TAG_WHITESPACE, text, at);
    const character = text.charAt(spaced);
    if (spaced >= text.length) {
      return undefined;
    }
    if (character === ">") {
      return { ...tag, end: spaced + 1, selfClosing: false };
    }
    if (character === "/" && text.charAt(spaced + 1) === ">" && !closing) {
      return { ...tag, end: spaced + 2, selfClosing: true };
    }
    if (closing) {
      return undefined;
    }
    if (character === "{") {
      const end = lexing.findBraceEnd(spaced);
      if (end === -1) {
        return undefined;
      }
      tag.problems.push({
        message: "Spread attributes are not allowed",
        offset: spaced,
      });
      at = end;
      continue;
    }
    if (spaced === at || !NAME_START.test(character)) {
      return undefined;
    }
    const attributeEnd = skip(ATTRIBUTE_CHARACTER, text, spaced);
    const name = text.slice(spaced, attributeEnd);
    const equals = skip(TAG_WHITESPACE, text, attributeEnd);
    if (text.charAt(equals) !== "=") {
      tag.attributes.push({ name, value: true, offset: spaced });
      at = attributeEnd;
      continue;
    }
    const value = lexValue(
      text,
      skip(TAG_WHITESPACE, text, equals + 1),
      name,
      lexing,
    );
    if (value === undefined) {
      return undefined;
    }
    tag.attributes.push({
      name,
      value: value.value,
      offset: spaced,
      ...(value.problem === undefined ? {} : { problem: value.problem }),
    });
    at = value.end;
  }
}

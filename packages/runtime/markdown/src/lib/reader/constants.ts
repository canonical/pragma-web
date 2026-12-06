/** The first character of a tag's or an attribute's name. */
export const NAME_START = /[A-Za-z_$]/;

/** A character of a tag's name, or of one part of a member name. */
export const NAME_CHARACTER = /[\w$-]/;

/** A character of an attribute's name. */
export const ATTRIBUTE_CHARACTER = /[\w$\-:.]/;

/** Whitespace between a tag's name and its attributes. */
export const TAG_WHITESPACE = /\s/;

/**
 * A task list item's check at the start of its first paragraph, as GFM
 * reads it: `[ ]`, `[x]` or `[X]` (a tab or a line ending also leaves it
 * unchecked), followed by a line ending, or by spaces or tabs and more text.
 */
export const TASK_CHECK = /^\[([\t\n xX])\](?=\n|[ \t]+(?![ \t]|$))/;

/** Line endings, which a text node is trimmed around. */
export const LINE_ENDING = /\r?\n|\r/g;

/** The longest footnote label GFM reads, in characters. */
export const MAX_FOOTNOTE_LABEL = 999;

/**
 * The HTML block start conditions that only an end marker closes, each
 * with its end marker.
 */
export const UNCLOSED_HTML: readonly (readonly [RegExp, RegExp])[] = [
  [
    /^<(?:script|pre|style|textarea)(?:\s|>|$)/i,
    /<\/(?:script|pre|style|textarea)>/i,
  ],
  [/^<!--/, /-->/],
  [/^<\?/, /\?>/],
  [/^<![A-Za-z]/, />/],
  [/^<!\[CDATA\[/, /\]\]>/],
];

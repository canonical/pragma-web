/** Matches the opening of a code fence: up to three spaces, then three or more backticks or tildes. */
export const FENCE_OPENING = /^ {0,3}(`{3,}|~{3,})/;

/** Matches a line that holds only a fence: fence characters and trailing whitespace. */
export const FENCE_ONLY = /^ {0,3}[`~]+\s*$/;

/** Matches a line that is blank or only whitespace. */
export const BLANK_LINE = /^\s*$/;

/** Matches a setext underline: `=` or `-` characters alone on a line. */
export const SETEXT_UNDERLINE = /^ {0,3}(=+|-+)[ \t]*$/;

/** The characters a thematic break is drawn with. */
export const THEMATIC_BREAK_CHARACTERS: ReadonlySet<string> = new Set([
  "-",
  "*",
  "_",
]);

/** Matches a list marker followed by whitespace or the end of the line. */
export const LIST_MARKER = /^([-+*]|\d{1,9}[.)])(?=[ \t]|$)/;

/** Matches a character CommonMark counts as punctuation for emphasis. */
export const PUNCTUATION = /[\p{P}\p{S}]/u;

/** Matches a capital letter, which starts a tag's name. */
export const CAPITAL = /[A-Z]/;

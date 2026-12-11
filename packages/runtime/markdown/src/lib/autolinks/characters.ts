import { UNICODE_PUNCTUATION, UNICODE_WHITESPACE } from "./constants.js";

/** Tell whether a character code is an ASCII letter. */
export function isAlpha(code: number): boolean {
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

/** Tell whether a character code is an ASCII letter or digit. */
export function isAlphanumeric(code: number): boolean {
  return isAlpha(code) || (code >= 48 && code <= 57);
}

/** Tell whether a character code may be part of an e-mail's local part. */
export function isAtext(code: number): boolean {
  return (
    code === 43 ||
    code === 45 ||
    code === 46 ||
    code === 95 ||
    isAlphanumeric(code)
  );
}

/** Tell whether a character code is a word character (`\w`) or `-`. */
export function isWordOrDash(code: number): boolean {
  return code === 45 || code === 95 || isAlphanumeric(code);
}

/** Tell whether the character at `at` is whitespace, or past the end. */
export function isSpaceAt(text: string, at: number): boolean {
  return at >= text.length || UNICODE_WHITESPACE.test(text.charAt(at));
}

/** Tell whether the character at `at` is punctuation or a symbol. */
export function isPunctuationAt(text: string, at: number): boolean {
  return UNICODE_PUNCTUATION.test(text.charAt(at));
}

/**
 * Tell whether something may start at `at` of a piece of text: at its
 * start, or after whitespace, punctuation or a symbol.
 */
export function isBoundaryAt(text: string, at: number): boolean {
  return at === 0 || isSpaceAt(text, at - 1) || isPunctuationAt(text, at - 1);
}

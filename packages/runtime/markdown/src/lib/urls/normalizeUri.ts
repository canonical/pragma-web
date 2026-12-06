/** Tell whether a character code is an ASCII letter or digit. */
function isAlphanumeric(code: number): boolean {
  return (
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122)
  );
}

/** The ASCII characters a URL keeps as they are. */
const KEPT_ASCII = /[!#$&-;=?-Z_a-z~]/;

/**
 * Percent-encode the characters of a URL that are not safe in one, as
 * CommonMark renderers do: ASCII outside the characters URLs use, and every
 * non-ASCII character, as UTF-8. An existing `%` escape is kept, and a lone
 * surrogate becomes U+FFFD.
 */
export default function normalizeUri(value: string): string {
  let result = "";
  let start = 0;
  let index = 0;
  while (index < value.length) {
    const code = value.charCodeAt(index);
    let replacement = "";
    let skip = 0;
    if (
      code === 37 &&
      isAlphanumeric(value.charCodeAt(index + 1)) &&
      isAlphanumeric(value.charCodeAt(index + 2))
    ) {
      skip = 2;
    } else if (code < 128) {
      if (!KEPT_ASCII.test(String.fromCharCode(code))) {
        replacement = String.fromCharCode(code);
      }
    } else if (code > 55_295 && code < 57_344) {
      const next = value.charCodeAt(index + 1);
      if (code < 56_320 && next > 56_319 && next < 57_344) {
        replacement = String.fromCharCode(code, next);
        skip = 1;
      } else {
        replacement = "�";
      }
    } else {
      replacement = String.fromCharCode(code);
    }
    if (replacement !== "") {
      result += value.slice(start, index) + encodeURIComponent(replacement);
      start = index + skip + 1;
    }
    index += skip + 1;
  }
  return result + value.slice(start);
}

import { URL_TRAIL_CHARACTERS } from "./constants.js";

/** Count a character in a string. */
function count(text: string, character: string): number {
  return text.split(character).length - 1;
}

/**
 * Split a URL found in plain text from the trail GFM leaves out of it
 * (`URL_TRAIL_CHARACTERS` at its end), keeping each `)` of the trail that
 * closes a `(` of the URL.
 */
export default function splitTrail(url: string): [string, string] {
  let start = url.length;
  while (start > 0 && URL_TRAIL_CHARACTERS.has(url.charCodeAt(start - 1))) {
    start -= 1;
  }
  let kept = url.slice(0, start);
  let rest = url.slice(start);
  const opened = count(kept, "(");
  let closed = count(kept, ")");
  let close = rest.indexOf(")");
  while (close !== -1 && opened > closed) {
    kept += rest.slice(0, close + 1);
    rest = rest.slice(close + 1);
    close = rest.indexOf(")");
    closed += 1;
  }
  return [kept, rest];
}

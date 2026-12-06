import addPiece from "./addPiece.js";
import { isAlphanumeric, isWordOrDash } from "./characters.js";
import findRunEnds from "./findRunEnds.js";
import type { AutolinkPiece } from "./types.js";

/** Tell whether a character code may be part of an address's local part. */
function isLocal(code: number): boolean {
  return code === 43 || code === 46 || isWordOrDash(code);
}

/**
 * Tell whether `scheme` (`mailto:` or `xmpp:`) ends just before `at`, at
 * the start of the text or after a character other than a letter, a digit
 * or `@`.
 */
function followsScheme(text: string, at: number, scheme: string): boolean {
  const from = at - scheme.length;
  const before = text.charCodeAt(from - 1);
  return (
    from >= 0 &&
    text.slice(from, at) === scheme &&
    (from === 0 || !(isAlphanumeric(before) || before === 64))
  );
}

/**
 * Find the e-mail addresses GFM links in plain text the parser left as
 * text: a local part of word characters, `+`, `-` and `.`, not after one of
 * those or after `mailto:` or `xmpp:`, then `@`, then dotted parts of word
 * characters and `-`, the last not ending in a digit, `-` or `_`. Linear in
 * the text's length: an address is tried only where a run of address
 * characters starts.
 */
export default function findTextEmails(text: string): AutolinkPiece[] {
  const localEnds = findRunEnds(text, isLocal);
  const partEnds = findRunEnds(text, isWordOrDash);
  const readDomain = (from: number): number => {
    // Indexed reads: these arrays are read once a character, where `.at()`
    // is ten times slower or more (measured on typed arrays).
    let end = partEnds[from] as number;
    let parts = end > from ? 1 : 0;
    while (
      parts > 0 &&
      text.charCodeAt(end) === 46 &&
      (partEnds[end + 1] as number) > end + 1
    ) {
      end = partEnds[end + 1] as number;
      parts += 1;
    }
    return parts > 1 && !/[-\d_]/.test(text.charAt(end - 1)) ? end : -1;
  };
  const pieces: AutolinkPiece[] = [];
  let start = 0;
  for (let at = 0; at < text.length; at += 1) {
    const localEnd = localEnds[at] as number;
    if (
      at < start ||
      localEnd === at ||
      text.charCodeAt(localEnd) !== 64 ||
      (at > 0 && isLocal(text.charCodeAt(at - 1))) ||
      followsScheme(text, at, "mailto:") ||
      followsScheme(text, at, "xmpp:")
    ) {
      continue;
    }
    const end = readDomain(localEnd + 1);
    if (end === -1) {
      continue;
    }
    const address = text.slice(at, end);
    addPiece(pieces, { text: text.slice(start, at) });
    addPiece(pieces, { text: address, href: `mailto:${address}` });
    start = end;
  }
  addPiece(pieces, { text: text.slice(start) });
  return pieces;
}

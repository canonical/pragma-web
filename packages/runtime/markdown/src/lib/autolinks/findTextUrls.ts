import addPiece from "./addPiece.js";
import { isBoundaryAt, isPunctuationAt, isWordOrDash } from "./characters.js";
import { BRACKETS } from "./constants.js";
import createTextIndex from "./createTextIndex.js";
import findRunEnds from "./findRunEnds.js";
import splitTrail from "./splitTrail.js";
import type { AutolinkPiece, TextIndex } from "./types.js";

/** Tell whether a part of a domain is empty, or holds a letter or digit and no `_`. */
function isGoodPart(index: TextIndex, from: number, to: number): boolean {
  return (
    to <= from ||
    (index.underscores(from, to) === 0 && index.alphanumerics(from, to) > 0)
  );
}

/**
 * Tell whether a domain, `from` to `to`, which holds a dot, has good last
 * two parts.
 */
function isCorrectDomain(index: TextIndex, from: number, to: number) {
  const lastDot = index.lastDotBefore(to);
  const secondDot = index.lastDotBefore(lastDot);
  return (
    isGoodPart(index, lastDot + 1, to) &&
    isGoodPart(index, Math.max(secondDot + 1, from), lastDot)
  );
}

/**
 * Find the URLs GFM links in plain text the parser left as text: at a
 * boundary, `http://`, `https://` or `www.`, then a domain of word
 * characters and `-` with a `.`, then anything up to a space. The trail is
 * left out and merged with the text after it. Linear in the text's length.
 */
export default function findTextUrls(text: string): AutolinkPiece[] {
  const index = createTextIndex(text);
  const wordEnds = findRunEnds(text, isWordOrDash);
  const domainEnds = findRunEnds(
    text,
    (code) => code === 46 || isWordOrDash(code),
  );
  const pathEnds = findRunEnds(
    text,
    (code) => code !== 9 && code !== 10 && code !== 13 && code !== 32,
  );
  const pieces: AutolinkPiece[] = [];
  let start = 0;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    const protocol =
      (code === 72 || code === 104 || code === 87 || code === 119) &&
      at >= start &&
      isBoundaryAt(text, at) &&
      !BRACKETS.has(text.charCodeAt(at - 1))
        ? /^(?:https?:\/\/|www(?=\.))/i.exec(text.slice(at, at + 8))
        : null;
    if (protocol === null) {
      continue;
    }
    const isWww = protocol[0].length === 3;
    const domainStart = at + protocol[0].length;
    // Indexed reads: these arrays are read once a character, where `.at()`
    // is ten times slower or more (measured on typed arrays).
    const dot = wordEnds[domainStart] as number;
    const urlStart = isWww ? at : domainStart;
    const domainEnd = domainEnds[dot + 1] as number;
    if (
      text.charCodeAt(dot) !== 46 ||
      isPunctuationAt(text, urlStart) ||
      !isCorrectDomain(index, urlStart, domainEnd)
    ) {
      continue;
    }
    const end = pathEnds[domainEnd] as number;
    const [url, trail] = splitTrail(text.slice(urlStart, end));
    const scheme = isWww ? "" : protocol[0];
    addPiece(pieces, { text: text.slice(start, at) });
    addPiece(pieces, {
      text: scheme + url,
      href: (isWww ? "http://" : scheme) + url,
    });
    addPiece(pieces, { text: trail });
    start = end;
  }
  addPiece(pieces, { text: text.slice(start) });
  return pieces;
}

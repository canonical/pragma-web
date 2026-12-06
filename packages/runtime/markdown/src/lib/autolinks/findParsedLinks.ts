import {
  isAlpha,
  isAlphanumeric,
  isAtext,
  isPunctuationAt,
  isSpaceAt,
} from "./characters.js";
import {
  BRACKETS,
  PATH_PUNCTUATION,
  TRAIL_CHARACTERS,
  WWW_PREVIOUS,
} from "./constants.js";
import createTextIndex from "./createTextIndex.js";
import type { ParsedLink, TextIndex } from "./types.js";

/** The readers of one text, each remembering what it has read. */
type Readers = {
  readonly text: string;
  readonly index: TextIndex;
  readonly isTrail: (at: number) => boolean;
  readonly domainEnds: Int32Array;
};

/**
 * Tell whether what follows `from` is a trail a URL leaves out: trail
 * characters, character references (`&amp;`), and `]` before a space or a
 * bracket, up to a space, `<` or the end. Each answer is kept for every
 * offset it covers, so the checks of a text cost linear time in all.
 */
function isTrailAt(text: string, known: Int8Array, from: number): boolean {
  const covered: number[] = [];
  let at = from;
  let result = false;
  for (;;) {
    if (known[at] !== 0) {
      result = known[at] === 1;
      break;
    }
    const code = text.charCodeAt(at);
    if (TRAIL_CHARACTERS.has(code)) {
      covered.push(at);
      at += 1;
    } else if (code === 38) {
      let end = at + 1;
      while (isAlpha(text.charCodeAt(end))) {
        end += 1;
      }
      if (end === at + 1 || text.charCodeAt(end) !== 59) {
        break;
      }
      covered.push(at);
      at = end + 1;
    } else if (code === 93) {
      covered.push(at);
      at += 1;
      const next = text.charCodeAt(at);
      if (isSpaceAt(text, at) || next === 40 || next === 91) {
        result = true;
        break;
      }
    } else {
      result = code === 60 || isSpaceAt(text, at);
      break;
    }
  }
  for (const offset of covered) {
    known[offset] = result ? 1 : 2;
  }
  return result;
}

/**
 * Find where a domain read from `from` stops: at a space, at punctuation
 * other than `-`, `.` and `_`, or at a `.` or `_` that starts a trail. Every
 * offset scanned stops at the same place, which is kept for it.
 */
function findDomainEnd({ text, isTrail, domainEnds }: Readers, from: number) {
  const scanned: number[] = [];
  let at = from;
  while (domainEnds[at] === -1) {
    const code = text.charCodeAt(at);
    const stops =
      code === 46 || code === 95
        ? isTrail(at)
        : isSpaceAt(text, at) || (code !== 45 && isPunctuationAt(text, at));
    if (stops) {
      domainEnds[at] = at;
      break;
    }
    scanned.push(at);
    at += 1;
  }
  // Indexed reads: these arrays are read once a character, where `.at()`
  // is ten times slower or more (measured on typed arrays).
  const end = domainEnds[at] as number;
  for (const offset of scanned) {
    domainEnds[offset] = end;
  }
  return end;
}

/**
 * Read a domain from `from`, as GFM reads a literal autolink's, and return
 * where it ends, or `-1`: it must hold a character other than `.` and `_`,
 * and its last two parts no `_`.
 */
function readDomain(readers: Readers, from: number): number {
  const { index } = readers;
  const end = findDomainEnd(readers, from);
  const lastDot = index.lastDotBefore(end);
  const secondDot = lastDot < from ? -1 : index.lastDotBefore(lastDot);
  const underscoreInLast =
    index.underscores(Math.max(lastDot + 1, from), end) > 0;
  const underscoreInLastButOne =
    lastDot >= from &&
    index.underscores(Math.max(secondDot + 1, from), lastDot) > 0;
  return index.others(from, end) > 0 &&
    !underscoreInLast &&
    !underscoreInLastButOne
    ? end
    : -1;
}

/**
 * Read a literal autolink's path from `from` and return where it ends: up
 * to a space or a trail, keeping each `)` that closes a `(` of the path.
 * A path is read only for a link, which the next link starts after, so
 * paths never overlap.
 */
function readPath({ text, isTrail }: Readers, from: number) {
  let at = from;
  let opened = 0;
  let closed = 0;
  for (;;) {
    const code = text.charCodeAt(at);
    if (code === 40) {
      opened += 1;
    } else if (code === 41 && closed < opened) {
      closed += 1;
    } else if (PATH_PUNCTUATION.has(code)) {
      if (isTrail(at)) {
        break;
      }
      closed += code === 41 ? 1 : 0;
    } else if (isSpaceAt(text, at)) {
      break;
    }
    at += 1;
  }
  return at;
}

/** Read a `www.` autolink at `at`, and return where it ends, or `-1`. */
function readWww(readers: Readers, at: number): number {
  const { text } = readers;
  if (
    text.slice(at, at + 4).toLowerCase() !== "www." ||
    at + 4 >= text.length
  ) {
    return -1;
  }
  const domainEnd = readDomain(readers, at);
  return domainEnd === -1 ? -1 : readPath(readers, domainEnd);
}

/**
 * Read an `http://` or `https://` autolink at `at`, and return where it
 * ends, or `-1`. Something other than a space, a control character or
 * punctuation must follow the slashes.
 */
function readProtocol(readers: Readers, at: number): number {
  const { text } = readers;
  const protocol = /^https?:\/\//i.exec(text.slice(at, at + 8));
  if (protocol === null) {
    return -1;
  }
  const start = at + protocol[0].length;
  const code = text.charCodeAt(start);
  if (
    code < 32 ||
    code === 127 ||
    isSpaceAt(text, start) ||
    isPunctuationAt(text, start)
  ) {
    return -1;
  }
  const domainEnd = readDomain(readers, start);
  return domainEnd === -1 ? -1 : readPath(readers, domainEnd);
}

/**
 * Read an e-mail autolink at `at`, and return where it ends, or `-1`: a
 * local part, `@`, then a domain with a dot, ending in a letter.
 */
function readEmail(text: string, at: number): number {
  let end = at;
  while (isAtext(text.charCodeAt(end))) {
    end += 1;
  }
  if (text.charCodeAt(end) !== 64) {
    return -1;
  }
  end += 1;
  let dot = false;
  let data = false;
  for (;;) {
    const code = text.charCodeAt(end);
    // A domain's first part may not be empty (GFM 6.9): `a@.c` is no address.
    if (code === 46 && data && isAlphanumeric(text.charCodeAt(end + 1))) {
      dot = true;
    } else if (code === 45 || code === 95 || isAlphanumeric(code)) {
      data = true;
    } else {
      break;
    }
    end += 1;
  }
  return data && dot && isAlpha(text.charCodeAt(end - 1)) ? end : -1;
}

/**
 * Find the literal autolinks GFM's parser reads in a run of text, each at
 * the first offset it can start: an e-mail address after anything but `/`
 * or another character of an address; a `www.` link after a space or `(`,
 * `*`, `_`, `[`, `]` or `~`; an `http://` or `https://` link after anything
 * but a letter. The start of the run may precede any of them. Linear in the
 * text's length.
 */
export default function findParsedLinks(text: string): ParsedLink[] {
  const known = new Int8Array(text.length + 1);
  const readers: Readers = {
    text,
    index: createTextIndex(text),
    isTrail: (at) => isTrailAt(text, known, at),
    domainEnds: new Int32Array(text.length + 1).fill(-1),
  };
  const links: ParsedLink[] = [];
  let at = 0;
  while (at < text.length) {
    const previous = at === 0 ? -1 : text.charCodeAt(at - 1);
    const code = text.charCodeAt(at);
    let end = -1;
    let scheme = "";
    if (isAtext(code) && previous !== 47 && !isAtext(previous)) {
      end = readEmail(text, at);
      scheme = "mailto:";
    }
    if (
      end === -1 &&
      (code === 87 || code === 119) &&
      (previous === -1 || WWW_PREVIOUS.has(previous))
    ) {
      end = readWww(readers, at);
      scheme = "http://";
    }
    if (
      end === -1 &&
      (code === 72 || code === 104) &&
      !isAlpha(previous) &&
      !BRACKETS.has(previous)
    ) {
      end = readProtocol(readers, at);
      scheme = "";
    }
    if (end === -1) {
      at += 1;
    } else {
      links.push({ start: at, end, href: scheme + text.slice(at, end) });
      at = end;
    }
  }
  return links;
}

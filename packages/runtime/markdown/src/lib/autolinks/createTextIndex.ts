import { isAlphanumeric } from "./characters.js";
import type { TextIndex } from "./types.js";

/**
 * Index a text once so questions about any of its ranges cost constant
 * time: where the last `.` before an offset is, and how many `_`, ASCII
 * letters or digits, and characters other than `.` and `_` a range holds.
 */
export default function createTextIndex(text: string): TextIndex {
  const size = text.length + 1;
  const lastDot = new Int32Array(size);
  const underscores = new Int32Array(size);
  const alphanumerics = new Int32Array(size);
  const others = new Int32Array(size);
  lastDot[0] = -1;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    // Indexed reads: these arrays are read once a character, where `.at()`
    // is ten times slower or more (measured on typed arrays).
    lastDot[at + 1] = code === 46 ? at : (lastDot[at] as number);
    underscores[at + 1] = (underscores[at] as number) + (code === 95 ? 1 : 0);
    alphanumerics[at + 1] =
      (alphanumerics[at] as number) + (isAlphanumeric(code) ? 1 : 0);
    others[at + 1] =
      (others[at] as number) + (code === 46 || code === 95 ? 0 : 1);
  }
  const between = (counts: Int32Array, from: number, to: number) =>
    (counts[to] as number) - (counts[from] as number);
  return {
    lastDotBefore: (at) => lastDot[at] as number,
    underscores: (from, to) => between(underscores, from, to),
    alphanumerics: (from, to) => between(alphanumerics, from, to),
    others: (from, to) => between(others, from, to),
  };
}

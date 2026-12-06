/**
 * Find, for every offset of a text, where the run of characters `accepts`
 * accepts that starts there ends, in one pass from the end.
 */
export default function findRunEnds(
  text: string,
  accepts: (code: number) => boolean,
): Int32Array {
  const ends = new Int32Array(text.length + 1);
  ends[text.length] = text.length;
  for (let at = text.length - 1; at >= 0; at -= 1) {
    ends[at] = accepts(text.charCodeAt(at)) ? (ends[at + 1] as number) : at;
  }
  return ends;
}

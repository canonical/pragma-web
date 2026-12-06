/**
 * Find, for every `{` of a text, where the brace-balanced value it opens
 * ends (just after its `}`), or `-1` when it never closes, in one pass. The
 * tag lexer asks for these ends at every `{` it meets, so a text full of
 * unclosed braces costs linear time rather than a scan to its end per tag.
 */
export default function findBraceEnds(text: string): Int32Array {
  const ends = new Int32Array(text.length).fill(-1);
  const open: number[] = [];
  for (let at = 0; at < text.length; at += 1) {
    const character = text.charCodeAt(at);
    if (character === 123) {
      open.push(at);
    } else if (character === 125 && open.length > 0) {
      ends[open.pop() as number] = at + 1;
    }
  }
  return ends;
}

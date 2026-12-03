/**
 * Writes one box of the ISO media file format: its size, its four-letter type, and what it holds.
 *
 * @param type - The box's type, four letters.
 * @param parts - What the box holds, in order.
 * @returns The box's bytes.
 */
export default function writeBox(
  type: string,
  ...parts: Uint8Array[]
): Uint8Array {
  const size = 8 + parts.reduce((sum, part) => sum + part.length, 0);
  const box = new Uint8Array(size);
  new DataView(box.buffer).setUint32(0, size);
  for (let at = 0; at < 4; at += 1) box[4 + at] = type.charCodeAt(at);
  let offset = 8;
  for (const part of parts) {
    box.set(part, offset);
    offset += part.length;
  }
  return box;
}

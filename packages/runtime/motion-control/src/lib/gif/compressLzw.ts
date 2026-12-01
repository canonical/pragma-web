import { MAX_CODE_BITS, MIN_CODE_SIZE } from "./constants.js";

/**
 * Compresses a picture's palette indices the way the GIF format asks: sequences already seen are written as one
 * code, and codes grow from nine bits to twelve as the table of sequences fills, then the table starts again.
 *
 * @param indices - One palette index per pixel.
 * @returns The stream of codes packed into bytes, lowest bit first, not yet cut into blocks.
 */
export default function compressLzw(indices: Uint8Array): Uint8Array {
  const clear = 1 << MIN_CODE_SIZE;
  const end = clear + 1;
  const out: number[] = [];
  let bits = 0;
  let held = 0;
  let size = MIN_CODE_SIZE + 1;
  let next = end + 1;
  let table = new Map<number, number>();
  const write = (code: number): void => {
    held |= code << bits;
    bits += size;
    while (bits >= 8) {
      out.push(held & 0xff);
      held >>>= 8;
      bits -= 8;
    }
  };
  write(clear);
  let prefix = indices.at(0);
  if (prefix !== undefined) {
    for (let at = 1; at < indices.length; at += 1) {
      const byte = indices[at] as number;
      const key = (prefix << 8) | byte;
      const known = table.get(key);
      if (known !== undefined) {
        prefix = known;
        continue;
      }
      write(prefix);
      if (next < 1 << MAX_CODE_BITS) {
        table.set(key, next);
        if (next === 1 << size) size += 1;
        next += 1;
      } else {
        // The table is full: say so, and start it again at nine bits.
        write(clear);
        table = new Map();
        size = MIN_CODE_SIZE + 1;
        next = end + 1;
      }
      prefix = byte;
    }
    write(prefix);
  }
  write(end);
  if (bits > 0) out.push(held & 0xff);
  return Uint8Array.from(out);
}

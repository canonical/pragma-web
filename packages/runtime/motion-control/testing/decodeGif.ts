import expandLzw from "./expandLzw.js";

/** A GIF read back, for tests: its size, its palette, and each picture's delay and palette indices. */
interface Decoded {
  signature: string;
  width: number;
  height: number;
  palette: Uint8Array;
  loops: boolean;
  pictures: { delay: number; indices: number[] }[];
}

/** Reads back a GIF written by this package: one palette for the whole file, then picture after picture. */
export default function decodeGif(bytes: Uint8Array): Decoded {
  const word = (at: number): number =>
    (bytes[at] as number) | ((bytes[at + 1] as number) << 8);
  const text = (from: number, length: number): string =>
    String.fromCharCode(...bytes.subarray(from, from + length));
  const paletteEnd = 13 + 768;
  const loops = text(paletteEnd + 3, 11) === "NETSCAPE2.0";
  const pictures: Decoded["pictures"] = [];
  // The block that says to play again comes first when there is one; the pictures follow.
  let at = loops ? paletteEnd + 19 : paletteEnd;
  while (bytes[at] === 0x21) {
    const delay = word(at + 4) * 10;
    at += 8 + 10;
    const minCodeSize = bytes[at] as number;
    at += 1;
    const data: number[] = [];
    while (bytes[at] !== 0) {
      const length = bytes[at] as number;
      data.push(...bytes.subarray(at + 1, at + 1 + length));
      at += 1 + length;
    }
    at += 1;
    pictures.push({
      delay,
      indices: expandLzw(Uint8Array.from(data), minCodeSize),
    });
  }
  return {
    signature: text(0, 6),
    width: word(6),
    height: word(8),
    palette: bytes.subarray(13, paletteEnd),
    loops,
    pictures,
  };
}

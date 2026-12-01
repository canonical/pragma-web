import compressLzw from "./compressLzw.js";
import { BLOCK_SIZE, MIN_CODE_SIZE } from "./constants.js";
import type { Quantized } from "./types.js";

const word = (value: number): [number, number] => [
  value & 0xff,
  (value >> 8) & 0xff,
];

/**
 * Writes pictures that share one palette as an animated GIF that plays again when it ends.
 *
 * @param quantized - The palette of 256 colours and the pictures as indices into it.
 * @param width - The width of every picture, in pixels.
 * @param height - The height of every picture, in pixels.
 * @param loop - Whether the file plays again when it ends; a viewer shows it once and stops on its last picture
 *   when not.
 * @returns The bytes of the file.
 */
export default function encodeGif(
  quantized: Quantized,
  width: number,
  height: number,
  loop = true,
): Uint8Array {
  const bytes: number[] = [];
  // The header and the screen: its size, and a palette of 256 colours for every picture.
  bytes.push(...Array.from("GIF89a", (letter) => letter.charCodeAt(0)));
  bytes.push(...word(width), ...word(height), 0xf7, 0, 0);
  bytes.push(...quantized.palette);
  // Play again, without end. A file without this block plays once.
  if (loop) {
    bytes.push(0x21, 0xff, 0x0b);
    bytes.push(...Array.from("NETSCAPE2.0", (letter) => letter.charCodeAt(0)));
    bytes.push(0x03, 0x01, 0, 0, 0);
  }
  for (const picture of quantized.pictures) {
    // How long the picture stays, in hundredths of a second; each picture replaces the one before it.
    const hundredths = Math.max(2, Math.round(picture.delay / 10));
    bytes.push(0x21, 0xf9, 0x04, 0x04, ...word(hundredths), 0, 0);
    bytes.push(0x2c, 0, 0, 0, 0, ...word(width), ...word(height), 0);
    bytes.push(MIN_CODE_SIZE);
    const data = compressLzw(picture.indices);
    for (let at = 0; at < data.length; at += BLOCK_SIZE) {
      const block = data.subarray(at, at + BLOCK_SIZE);
      bytes.push(block.length, ...block);
    }
    bytes.push(0);
  }
  bytes.push(0x3b);
  return Uint8Array.from(bytes);
}

import { PALETTE_SIZE } from "./constants.js";
import type { Picture, Quantized } from "./types.js";

/** A colour reduced to five bits per channel: near colours share a key, so they are counted together. */
const keyOf = (red: number, green: number, blue: number): number =>
  ((red >> 3) << 10) | ((green >> 3) << 5) | (blue >> 3);

/**
 * Reduces pictures to one shared palette of 256 colours: the colours used most across all of them. A colour
 * that did not make the palette takes the nearest one that did.
 *
 * An interface is drawn in few colours, so its commonest ones cover it; what is lost is the rarest shades of
 * its smoothed edges. Transparent pixels are read as their colour, since a GIF frame here is always opaque.
 *
 * @param pictures - The pictures, all of one size.
 * @returns The palette, and each picture as indices into it.
 */
export default function quantizePictures(pictures: Picture[]): Quantized {
  const counts = new Map<number, number>();
  const first = new Map<number, [number, number, number]>();
  for (const picture of pictures) {
    const { rgba } = picture;
    for (let at = 0; at < rgba.length; at += 4) {
      const red = rgba[at] as number;
      const green = rgba[at + 1] as number;
      const blue = rgba[at + 2] as number;
      const key = keyOf(red, green, blue);
      const count = counts.get(key);
      if (count === undefined) first.set(key, [red, green, blue]);
      counts.set(key, (count ?? 0) + 1);
    }
  }
  const kept = Array.from(counts.entries())
    .sort((one, other) => other[1] - one[1])
    .slice(0, PALETTE_SIZE)
    .map(([key]) => key);
  const palette = new Uint8Array(PALETTE_SIZE * 3);
  const indexOf = new Map<number, number>();
  kept.forEach((key, index) => {
    palette.set(first.get(key) as [number, number, number], index * 3);
    indexOf.set(key, index);
  });
  // The nearest kept colour, for a colour that was too rare to keep. Found once per colour, then remembered.
  const nearest = (red: number, green: number, blue: number): number => {
    let best = 0;
    let least = Number.POSITIVE_INFINITY;
    for (let index = 0; index < kept.length; index += 1) {
      const far =
        ((palette[index * 3] as number) - red) ** 2 +
        ((palette[index * 3 + 1] as number) - green) ** 2 +
        ((palette[index * 3 + 2] as number) - blue) ** 2;
      if (far < least) {
        least = far;
        best = index;
      }
    }
    return best;
  };
  return {
    palette,
    pictures: pictures.map(({ rgba, delay }) => {
      const indices = new Uint8Array(rgba.length / 4);
      for (let at = 0; at < indices.length; at += 1) {
        const red = rgba[at * 4] as number;
        const green = rgba[at * 4 + 1] as number;
        const blue = rgba[at * 4 + 2] as number;
        const key = keyOf(red, green, blue);
        let index = indexOf.get(key);
        if (index === undefined) {
          index = nearest(red, green, blue);
          indexOf.set(key, index);
        }
        indices[at] = index;
      }
      return { indices, delay };
    }),
  };
}

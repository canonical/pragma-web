import { describe, expect, it } from "vitest";
import quantizePictures from "./quantizePictures.js";

const picture = (colours: number[][], delay = 100) => ({
  rgba: Uint8Array.from(
    colours.flatMap(([r, g, b]) => [r, g, b, 255] as number[]),
  ),
  delay,
});
const colourAt = (palette: Uint8Array, index: number): number[] =>
  Array.from(palette.subarray(index * 3, index * 3 + 3));

describe("quantizePictures", () => {
  it("gives every picture one palette, and each pixel the index of its colour", () => {
    const ink = [10, 20, 30];
    const paper = [250, 250, 240];
    const found = quantizePictures([
      picture([ink, paper, paper]),
      picture([paper, ink, ink], 400),
    ]);
    expect(found.palette).toHaveLength(768);
    expect(found.pictures.map((one) => one.delay)).toEqual([100, 400]);
    const [first, second] = found.pictures.map((one) =>
      Array.from(one.indices),
    );
    expect(first?.map((index) => colourAt(found.palette, index))).toEqual([
      ink,
      paper,
      paper,
    ]);
    expect(second?.map((index) => colourAt(found.palette, index))).toEqual([
      paper,
      ink,
      ink,
    ]);
  });
  it("puts the colours used most first", () => {
    const found = quantizePictures([
      picture([
        [0, 0, 0],
        [200, 0, 0],
        [200, 0, 0],
      ]),
    ]);
    expect(colourAt(found.palette, 0)).toEqual([200, 0, 0]);
  });
  it("counts near colours as one, and shows the first of them seen", () => {
    const found = quantizePictures([
      picture([
        [100, 100, 100],
        [101, 102, 103],
      ]),
    ]);
    expect(Array.from(found.pictures.at(0)?.indices ?? [])).toEqual([0, 0]);
    expect(colourAt(found.palette, 0)).toEqual([100, 100, 100]);
  });
  it("gives a colour too rare for the palette the nearest one kept", () => {
    // 256 colours seen twice fill the palette; one more, seen once, has to take a neighbour.
    const kept = Array.from({ length: 256 }, (_, n) => [
      (n % 16) * 16,
      Math.floor(n / 16) * 16,
      0,
    ]);
    const rare = [8, 8, 248];
    const found = quantizePictures([
      picture([...kept, ...kept, rare, rare.map((v) => v + 1)]),
    ]);
    const indices = Array.from(found.pictures.at(0)?.indices ?? []);
    const shown = colourAt(found.palette, indices.at(-2) ?? -1);
    expect(shown).toEqual([0, 0, 0]);
    expect(indices.at(-1)).toBe(indices.at(-2));
  });
});

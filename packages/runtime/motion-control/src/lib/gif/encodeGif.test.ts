import { describe, expect, it } from "vitest";
import decodeGif from "../../../testing/decodeGif.js";
import encodeGif from "./encodeGif.js";

const palette = Uint8Array.from({ length: 768 }, (_, at) => at % 251);

describe("encodeGif", () => {
  it("writes a file that says what it is, how big it is, and that it plays again", () => {
    const bytes = encodeGif(
      {
        palette,
        pictures: [
          { indices: Uint8Array.from([0, 1, 2, 3, 4, 5]), delay: 100 },
        ],
      },
      3,
      2,
    );
    const read = decodeGif(bytes);
    expect(read.signature).toBe("GIF89a");
    expect([read.width, read.height]).toEqual([3, 2]);
    expect(read.loops).toBe(true);
    expect(Array.from(read.palette)).toEqual(Array.from(palette));
    expect(bytes.at(-1)).toBe(0x3b);
  });
  it("writes a file that plays once when asked not to play again", () => {
    const picture = { indices: Uint8Array.from([0, 1]), delay: 100 };
    const once = encodeGif({ palette, pictures: [picture] }, 2, 1, false);
    const read = decodeGif(once);
    expect(read.loops).toBe(false);
    expect(read.pictures.map((one) => one.delay)).toEqual([100]);
    expect(once.length).toBe(
      encodeGif({ palette, pictures: [picture] }, 2, 1).length - 19,
    );
  });
  it("carries every picture with its pixels and how long it stays", () => {
    const pictures = [
      { indices: Uint8Array.from([0, 0, 1, 1]), delay: 1200 },
      { indices: Uint8Array.from([1, 1, 0, 0]), delay: 100 },
    ];
    const read = decodeGif(encodeGif({ palette, pictures }, 2, 2));
    expect(read.pictures).toEqual([
      { delay: 1200, indices: [0, 0, 1, 1] },
      { delay: 100, indices: [1, 1, 0, 0] },
    ]);
  });
  it("never lets a picture stay less than a viewer will show", () => {
    const read = decodeGif(
      encodeGif(
        { palette, pictures: [{ indices: Uint8Array.from([0]), delay: 4 }] },
        1,
        1,
      ),
    );
    expect(read.pictures.at(0)?.delay).toBe(20);
  });
  it("cuts a large picture's data into blocks, and it still reads back", () => {
    let seed = 7;
    const indices = Uint8Array.from({ length: 5000 }, () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return (seed >> 8) & 0xff;
    });
    const read = decodeGif(
      encodeGif({ palette, pictures: [{ indices, delay: 100 }] }, 100, 50),
    );
    expect(read.pictures.at(0)?.indices).toEqual(Array.from(indices));
  });
});

import { describe, expect, it } from "vitest";
import expandLzw from "../../../testing/expandLzw.js";
import compressLzw from "./compressLzw.js";

const roundTrip = (indices: number[]): number[] =>
  expandLzw(compressLzw(Uint8Array.from(indices)));

describe("compressLzw", () => {
  it("writes a stream that reads back to the same indices", () => {
    const indices = [1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 0, 255];
    expect(roundTrip(indices)).toEqual(indices);
  });
  it("writes one long run as a few codes", () => {
    const run = Array.from({ length: 4000 }, () => 7);
    const compressed = compressLzw(Uint8Array.from(run));
    expect(compressed.length).toBeLessThan(200);
    expect(expandLzw(compressed)).toEqual(run);
  });
  it("starts its table again when it is full, and still reads back", () => {
    // A sequence with no repeats to speak of fills the table of 4,096 codes more than once.
    let seed = 1;
    const noise = Array.from({ length: 30000 }, () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return (seed >> 8) & 0xff;
    });
    expect(roundTrip(noise)).toEqual(noise);
  });
  it("writes nothing but a start and an end for no pixels", () => {
    expect(roundTrip([])).toEqual([]);
    expect(roundTrip([9])).toEqual([9]);
  });
});

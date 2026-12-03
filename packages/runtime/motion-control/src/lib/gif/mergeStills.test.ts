import { describe, expect, it } from "vitest";
import mergeStills from "./mergeStills.js";

const picture = (pixels: number[], delay = 100) => ({
  rgba: Uint8Array.from(pixels),
  delay,
});

describe("mergeStills", () => {
  it("makes one picture of a run of identical ones, staying as long as all of them", () => {
    const merged = mergeStills([
      picture([1, 2]),
      picture([1, 2]),
      picture([1, 2], 300),
      picture([9, 9]),
    ]);
    expect(merged.map((one) => [Array.from(one.rgba), one.delay])).toEqual([
      [[1, 2], 500],
      [[9, 9], 100],
    ]);
  });
  it("keeps pictures that differ, and ones of another size, apart", () => {
    expect(
      mergeStills([picture([1, 2]), picture([1, 3]), picture([1, 3, 0])]),
    ).toHaveLength(3);
  });
  it("does not merge a picture with one further back", () => {
    expect(
      mergeStills([picture([1]), picture([2]), picture([1])]),
    ).toHaveLength(3);
  });
  it("leaves the pictures it was given as they were", () => {
    const given = [picture([1]), picture([1])];
    mergeStills(given);
    expect(given.map((one) => one.delay)).toEqual([100, 100]);
  });
  it("is empty for no pictures", () => {
    expect(mergeStills([])).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import readBoxes from "../../../testing/readBoxes.js";
import writeBox from "./writeBox.js";
import writeMp4 from "./writeMp4.js";

const description = Uint8Array.from([1, 100, 0, 51, 255, 225]);
const samples = [
  { data: Uint8Array.from([0, 0, 0, 2, 101, 136]), key: true },
  { data: Uint8Array.from([0, 0, 0, 1, 65]), key: false },
  { data: Uint8Array.from([0, 0, 0, 1, 66]), key: false },
  { data: Uint8Array.from([0, 0, 0, 2, 101, 137]), key: true },
];
const file = writeMp4({
  width: 3840,
  height: 2400,
  fps: 30,
  description,
  samples,
});
const view = new DataView(file.buffer);
type Found = ReturnType<typeof readBoxes>[number];
const find = (boxes: Found[], path: string[]): Found => {
  let found: Found | undefined;
  let within = boxes;
  for (const type of path) {
    found = within.find((box) => box.type === type);
    if (found === undefined) throw new Error(`no ${type} in ${path.join("/")}`);
    within = found.children;
  }
  return found as Found;
};
const boxes = readBoxes(file);
const at = (path: string[], offset: number): number =>
  view.getUint32(find(boxes, path).start + offset);
const STBL = ["moov", "trak", "mdia", "minf", "stbl"];

describe("writeBox", () => {
  it("writes its size, its type and what it holds", () => {
    expect(
      Array.from(
        writeBox("abcd", Uint8Array.from([1, 2]), Uint8Array.from([3])),
      ),
    ).toEqual([0, 0, 0, 11, 97, 98, 99, 100, 1, 2, 3]);
  });
});

describe("writeMp4", () => {
  it("is a file of the ISO family that names H.264, with its index before its pictures", () => {
    expect(boxes.map((box) => box.type)).toEqual(["ftyp", "moov", "mdat"]);
    const brand = String.fromCharCode(...file.subarray(8, 12));
    expect(brand).toBe("isom");
    expect(String.fromCharCode(...file.subarray(16, 32))).toBe(
      "isomiso2avc1mp41",
    );
  });
  it("says how long it lasts, in units that divide a second evenly by its rate", () => {
    // mvhd: version and flags, two times, then the timescale and the duration.
    expect(at(["moov", "mvhd"], 12)).toBe(90000);
    expect(at(["moov", "mvhd"], 16)).toBe(4 * 3000);
    expect(at(["moov", "trak", "mdia", "mdhd"], 12)).toBe(90000);
    expect(at([...STBL, "stts"], 4)).toBe(1);
    expect(at([...STBL, "stts"], 8)).toBe(4);
    expect(at([...STBL, "stts"], 12)).toBe(3000);
  });
  it("gives its track and its pictures the size asked", () => {
    // tkhd ends with the width and the height, as numbers with sixteen bits after the point.
    const tkhd = find(boxes, ["moov", "trak", "tkhd"]);
    expect(view.getUint32(tkhd.end - 8)).toBe(3840 * 65536);
    expect(view.getUint32(tkhd.end - 4)).toBe(2400 * 65536);
    const avc1 = find(boxes, [...STBL, "stsd", "avc1"]);
    expect(view.getUint16(avc1.start + 24)).toBe(3840);
    expect(view.getUint16(avc1.start + 26)).toBe(2400);
  });
  it("carries the decoder's configuration as the encoder gave it", () => {
    const avcC = find(boxes, [...STBL, "stsd", "avc1", "avcC"]);
    expect(Array.from(file.subarray(avcC.start, avcC.end))).toEqual(
      Array.from(description),
    );
  });
  it("lists the pictures a player can start from, and the size of each", () => {
    expect(at([...STBL, "stss"], 4)).toBe(2);
    expect(at([...STBL, "stss"], 8)).toBe(1);
    expect(at([...STBL, "stss"], 12)).toBe(4);
    expect(at([...STBL, "stsz"], 8)).toBe(4);
    expect(
      [0, 1, 2, 3].map((index) => at([...STBL, "stsz"], 12 + index * 4)),
    ).toEqual([6, 5, 5, 6]);
    expect(at([...STBL, "stsc"], 12)).toBe(4);
  });
  it("points at the pictures where they are, one after another", () => {
    const offset = at([...STBL, "stco"], 8);
    const mdat = find(boxes, ["mdat"]);
    expect(offset).toBe(mdat.start);
    expect(Array.from(file.subarray(mdat.start, mdat.end))).toEqual(
      samples.flatMap((sample) => Array.from(sample.data)),
    );
  });
  it("names its track as video, in no language in particular", () => {
    const hdlr = find(boxes, ["moov", "trak", "mdia", "hdlr"]);
    expect(
      String.fromCharCode(...file.subarray(hdlr.start + 8, hdlr.start + 12)),
    ).toBe("vide");
    expect(
      view.getUint16(find(boxes, ["moov", "trak", "mdia", "mdhd"]).start + 20),
    ).toBe(0x55c4);
  });
});

import { IDENTITY_MATRIX, TIMESCALE } from "./constants.js";
import type { EncodedVideo } from "./types.js";
import writeBox from "./writeBox.js";

/** Big-endian numbers of 16 and 32 bits, as the format writes them. */
const numbers = (...values: [bits: 16 | 32, value: number][]): Uint8Array => {
  const bytes = new Uint8Array(
    values.reduce((sum, [bits]) => sum + bits / 8, 0),
  );
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (const [bits, value] of values) {
    if (bits === 16) view.setUint16(at, value);
    else view.setUint32(at, value);
    at += bits / 8;
  }
  return bytes;
};
const u32 = (...values: number[]): Uint8Array =>
  numbers(...values.map((value): [32, number] => [32, value]));
const text = (value: string): Uint8Array =>
  Uint8Array.from(value, (letter) => letter.charCodeAt(0));
/** A full box carries a version and flags before what it holds. */
const fullBox = (
  type: string,
  flags: number,
  ...parts: Uint8Array[]
): Uint8Array => writeBox(type, u32(flags), ...parts);

/**
 * Writes an encoded H.264 video as an MP4 file that plays in browsers, presentation software and video players:
 * one track, every picture of the same duration, the index at the front so the file plays as it loads.
 *
 * @param video - The size, the rate, the decoder's configuration and the encoded pictures.
 * @returns The bytes of the file.
 */
export default function writeMp4(video: EncodedVideo): Uint8Array {
  const { width, height, fps, description, samples } = video;
  const delta = Math.round(TIMESCALE / fps);
  const duration = delta * samples.length;
  const matrix = u32(...IDENTITY_MATRIX);
  const keys = samples.flatMap((sample, index) =>
    sample.key ? [index + 1] : [],
  );

  const ftyp = writeBox(
    "ftyp",
    text("isom"),
    u32(512),
    text("isomiso2avc1mp41"),
  );
  // The index points at the pictures, which follow it, so it is written once to learn its size, then again.
  const moov = (offset: number): Uint8Array =>
    writeBox(
      "moov",
      fullBox(
        "mvhd",
        0,
        u32(0, 0, TIMESCALE, duration, 0x00010000),
        numbers([16, 0x0100], [16, 0]),
        u32(0, 0),
        matrix,
        u32(0, 0, 0, 0, 0, 0, 2),
      ),
      writeBox(
        "trak",
        fullBox(
          "tkhd",
          0x000003,
          u32(0, 0, 1, 0, duration, 0, 0),
          numbers([16, 0], [16, 0], [16, 0], [16, 0]),
          matrix,
          u32(width * 0x10000, height * 0x10000),
        ),
        writeBox(
          "mdia",
          fullBox(
            "mdhd",
            0,
            u32(0, 0, TIMESCALE, duration),
            numbers([16, 0x55c4], [16, 0]),
          ),
          fullBox(
            "hdlr",
            0,
            u32(0),
            text("vide"),
            u32(0, 0, 0),
            text("VideoHandler\0"),
          ),
          writeBox(
            "minf",
            fullBox("vmhd", 1, numbers([16, 0], [16, 0], [16, 0], [16, 0])),
            writeBox("dinf", fullBox("dref", 0, u32(1), fullBox("url ", 1))),
            writeBox(
              "stbl",
              fullBox(
                "stsd",
                0,
                u32(1),
                writeBox(
                  "avc1",
                  new Uint8Array(6),
                  numbers([16, 1], [16, 0], [16, 0]),
                  u32(0, 0, 0),
                  numbers([16, width], [16, height]),
                  u32(0x00480000, 0x00480000, 0),
                  numbers([16, 1]),
                  new Uint8Array(32),
                  numbers([16, 0x0018], [16, 0xffff]),
                  writeBox("avcC", description),
                ),
              ),
              fullBox("stts", 0, u32(1, samples.length, delta)),
              fullBox("stss", 0, u32(keys.length, ...keys)),
              fullBox("stsc", 0, u32(1, 1, samples.length, 1)),
              fullBox(
                "stsz",
                0,
                u32(0, samples.length, ...samples.map((s) => s.data.length)),
              ),
              fullBox("stco", 0, u32(1, offset)),
            ),
          ),
        ),
      ),
    );
  const index = moov(0);
  const mdat = writeBox("mdat", ...samples.map((sample) => sample.data));
  const file = new Uint8Array(ftyp.length + index.length + mdat.length);
  file.set(ftyp, 0);
  file.set(moov(ftyp.length + index.length + 8), ftyp.length);
  file.set(mdat, ftyp.length + index.length);
  return file;
}

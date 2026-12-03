/** A box of an MP4 file read back, for tests: its type, where its content starts, and the boxes inside it. */
interface Box {
  type: string;
  /** Where the box's content starts in the file, after its size and type. */
  start: number;
  /** Where the box ends in the file. */
  end: number;
  children: Box[];
}

/** The boxes that hold other boxes, and how many bytes of their own they carry before them. */
const CONTAINERS: Record<string, number> = {
  moov: 0,
  trak: 0,
  mdia: 0,
  minf: 0,
  dinf: 0,
  stbl: 0,
  dref: 8,
  stsd: 8,
  avc1: 78,
};

/**
 * Reads the boxes of an MP4 file into a tree, for tests to look into. Written from the format's description
 * and not from the writer, so a test that writes and reads back fails when either side is wrong.
 */
export default function readBoxes(
  bytes: Uint8Array,
  from = 0,
  to = bytes.length,
): Box[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const boxes: Box[] = [];
  let at = from;
  while (at < to) {
    const size = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const skip = CONTAINERS[type];
    boxes.push({
      type,
      start: at + 8,
      end: at + size,
      children:
        skip === undefined ? [] : readBoxes(bytes, at + 8 + skip, at + size),
    });
    at += size;
  }
  return boxes;
}

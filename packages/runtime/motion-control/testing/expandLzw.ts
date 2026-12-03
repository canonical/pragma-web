/**
 * Reads back the stream of codes a GIF picture carries, to the palette indices it stands for.
 *
 * Written from the format's description and not from the encoder, so that a test which compresses and reads
 * back fails when either side is wrong.
 */
export default function expandLzw(data: Uint8Array, minCodeSize = 8): number[] {
  const clear = 1 << minCodeSize;
  const end = clear + 1;
  const out: number[] = [];
  let table: number[][] = [];
  let size = minCodeSize + 1;
  let previous: number[] | undefined;
  let held = 0;
  let bits = 0;
  let at = 0;
  const start = (): void => {
    table = Array.from({ length: end + 1 }, (_, code) => [code]);
    size = minCodeSize + 1;
    previous = undefined;
  };
  start();
  for (;;) {
    while (bits < size) {
      held |= (data[at] as number) << bits;
      bits += 8;
      at += 1;
    }
    const code = held & ((1 << size) - 1);
    held >>>= size;
    bits -= size;
    if (code === end) return out;
    if (code === clear) {
      start();
      continue;
    }
    // A code the table does not hold yet can only be the sequence before it, followed by its own first index.
    const entry: number[] = table[code] ?? [
      ...(previous as number[]),
      (previous as number[])[0] as number,
    ];
    out.push(...entry);
    if (previous !== undefined) {
      table.push([...previous, entry[0] as number]);
      if (table.length === 1 << size && size < 12) size += 1;
    }
    previous = entry;
  }
}

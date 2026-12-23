import type { DisplayEntry } from "../display/index.js";
import type { MountedRange, MountedRow, RowLayout } from "./types.js";

/**
 * Lay a range out as one flat list of rows, so a row keeps its element as it
 * moves between runs: the space between two runs goes to the first row of the
 * later one.
 *
 * @param range - The runs to mount, and the space around them.
 * @param entries - The entries the runs index.
 * @returns The rows, and the space before and after them.
 */
export default function layOutRows(
  { runs, after }: MountedRange,
  entries: readonly DisplayEntry[],
): RowLayout {
  const rows = runs.flatMap((run, at): MountedRow[] =>
    entries.slice(run.start, run.end).map((entry, offset) => ({
      entry,
      gap: at > 0 && offset === 0 ? run.before : 0,
    })),
  );
  return { rows, before: runs.at(0)?.before ?? 0, after };
}

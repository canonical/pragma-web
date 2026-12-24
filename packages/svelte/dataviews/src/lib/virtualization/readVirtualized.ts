import { VIRTUALIZED } from "./constants.js";
import type { Virtualized } from "./types.js";

/**
 * Read what a table was given as `virtualization`. It loads nothing of the
 * body that mounts the rows: the descriptor brings that along.
 *
 * @param virtualization - What the table was given.
 * @returns The body and its estimate.
 * @throws For anything `virtualizeRows` did not return.
 */
export default function readVirtualized(virtualization: object): Virtualized {
  const held: unknown = Reflect.get(virtualization, VIRTUALIZED);
  if (held === undefined) {
    throw new Error(
      "DataViewsTable takes as virtualization what virtualizeRows returned",
    );
  }
  return held as Virtualized;
}

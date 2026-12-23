import type { DisplayEntry } from "../display/index.js";
import type { RowModel } from "../rows/index.js";

/**
 * The entries showing another record under the id they kept, whose height may
 * have changed with it. A status needs no such check: its entry leaves while
 * the next request is pending, and its measurement with it.
 *
 * @param entries - The entries displayed now.
 * @param before - The records they showed before.
 * @param after - The records they show now.
 * @returns The ids of those entries.
 */
export default function listReplaced(
  entries: readonly DisplayEntry[],
  before: RowModel<object>,
  after: RowModel<object>,
): readonly string[] {
  return entries.flatMap((entry) => {
    if (entry.kind !== "record") return [];
    const record = before.findRecord(entry.rowId);
    return record === undefined || record === after.findRecord(entry.rowId)
      ? []
      : [entry.id];
  });
}

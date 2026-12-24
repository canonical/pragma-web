import { createArraySource, type Source } from "@canonical/dataviews-core";
import {
  type Machine,
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";

/**
 * Build a source that can archive and delete machines. Both actions take the
 * machines out of the collection, and every live request delivers again.
 *
 * @returns The source.
 */
export default function createManagedSource(): Source<Machine> {
  let remaining: readonly Machine[] = storyMachines;
  const overAnyRows = { targets: "explicit", limit: null } as const;
  const managed = createArraySource({
    rows: remaining,
    collection: machineCollection,
    actions: { archive: overAnyRows, delete: overAnyRows },
    runAction: async ({ targets }) => {
      const ids = targets.kind === "explicit" ? targets.ids : [];
      remaining = remaining.filter((row) => !ids.includes(row.id));
      managed.setRows(remaining);
      return ids.map((target) => ({
        target,
        status: "succeeded" as const,
      }));
    },
  });
  return managed;
}

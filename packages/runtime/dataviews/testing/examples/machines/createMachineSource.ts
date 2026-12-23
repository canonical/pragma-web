import { createArraySource, type Source } from "../../../src/lib/index.js";
import { machineCollection, storyMachines } from "./fixtures.js";
import type { Machine, MachineSourceConfig } from "./types.js";

/**
 * A local-array source over the machines, or over a caller's own rows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createMachineSource({
  rows = storyMachines,
  defaultSort,
}: MachineSourceConfig = {}): Source<Machine> {
  return createArraySource({
    rows,
    collection: machineCollection,
    searchFields: ["name", "owner"],
    ...(defaultSort === undefined ? {} : { defaultSort }),
  });
}

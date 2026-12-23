import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A source whose collection has nothing in it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createEmptySource(): Source<Machine> {
  return createMachineSource({ rows: [] });
}

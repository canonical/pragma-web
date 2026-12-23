import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A source that accepts a request and never answers it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createPendingSource(): Source<Machine> {
  return {
    ...createMachineSource(),
    readDelivery: () => null,
    execute: () => () => undefined,
  };
}

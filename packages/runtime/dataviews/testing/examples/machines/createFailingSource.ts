import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A source that fails every request: the inventory cannot be reached.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createFailingSource(): Source<Machine> {
  return {
    ...createMachineSource(),
    readDelivery: () => null,
    execute: (_request, deliver) => {
      deliver({
        status: "failed",
        failure: {
          reason: "the machine inventory could not be reached",
          cause: null,
          transient: null,
        },
      });
      return () => undefined;
    },
  };
}

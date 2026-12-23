import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A machine source that answers every request as forbidden to the reader.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createForbiddingSource(): Source<Machine> {
  return {
    ...createMachineSource(),
    readDelivery: () => null,
    execute: (_request, deliver) => {
      deliver({ status: "forbidden", cause: null });
      return () => undefined;
    },
  };
}

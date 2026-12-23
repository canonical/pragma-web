import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A source that orders by one term at a time: a further term is refused, and
 * the heading that asked for it says why.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createOneTermSource(): Source<Machine> {
  const source = createMachineSource();
  return {
    ...source,
    capabilities: {
      ...source.capabilities,
      sort: { ...source.capabilities.sort, terms: 1 },
    },
  };
}

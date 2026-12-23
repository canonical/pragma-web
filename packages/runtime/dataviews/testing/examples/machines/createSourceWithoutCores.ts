import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A source that cannot filter or order by cores: its declaration leaves
 * the field out, so no part may offer it, though the collection has it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSourceWithoutCores(): Source<Machine> {
  const source = createMachineSource();
  const { cores: _cores, ...filter } = source.capabilities.filter;
  return {
    ...source,
    capabilities: {
      ...source.capabilities,
      filter,
      sort: {
        ...source.capabilities.sort,
        fields: source.capabilities.sort.fields.filter(
          (field) => field !== "cores",
        ),
      },
    },
  };
}

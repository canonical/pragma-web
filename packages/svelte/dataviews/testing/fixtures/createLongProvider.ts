import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  type Machine,
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import type { FixtureProvider } from "./types.js";

/**
 * Build a provider over many machines, all on one page: a table long enough
 * to mount only some of its rows.
 *
 * @param count - How many machines the page holds.
 * @returns The provider.
 */
export default function createLongProvider(count: number): FixtureProvider {
  const [first] = storyMachines;
  const rows = Array.from(
    { length: count },
    (_unused, at): Machine => ({
      ...(storyMachines[at % storyMachines.length] ?? first),
      id: `m-${at + 1}`,
      name: `host-${at + 1}`,
    }),
  );
  return createDataViewsProvider({
    collection: machineCollection,
    source: createArraySource({ collection: machineCollection, rows }),
    initialState: { query: `page=1&size=${count}` },
  });
}

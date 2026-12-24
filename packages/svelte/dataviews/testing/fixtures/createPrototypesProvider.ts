import {
  createDataViewsProvider,
  type Source,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { FixtureProvider } from "./types.js";

/**
 * Build a provider over the example machines, five to a page, that asks its
 * source for the facets the prototype charts draw: the statuses' counts and
 * the cores' range.
 *
 * @param source - The source; the example machines', which answers at once,
 * when left out.
 * @returns The provider.
 */
export default function createPrototypesProvider(
  source: Source<Machine> = createMachineSource(),
): FixtureProvider {
  return createDataViewsProvider({
    collection: machineCollection,
    source,
    facets: ["status", "cores"],
    initialState: { query: "page=1&size=5" },
  });
}

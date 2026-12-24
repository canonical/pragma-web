import {
  createDataViewsProvider,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { FixtureProvider } from "./types.js";

/**
 * Build a provider over the example machines, five to a page.
 *
 * @param navigation - The navigation adapter; left out, the query lives in
 * memory, so no address can say a page.
 * @returns The provider.
 */
export default function createFixtureProvider(
  navigation?: NavigationAdapter,
): FixtureProvider {
  return createDataViewsProvider({
    collection: machineCollection,
    source: createMachineSource(),
    ...(navigation === undefined ? {} : { navigation }),
    initialState: { query: "page=1&size=5" },
  });
}

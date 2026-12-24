import {
  createDataViewsProvider,
  createSavedViews,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  createStandInViewStore,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { FixtureProvider } from "./types.js";

/**
 * Build a provider over the example machines, five to a page, which keeps
 * saved views in a store that lists none.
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
    views: createSavedViews(createStandInViewStore()),
    ...(navigation === undefined ? {} : { navigation }),
    initialState: { query: "page=1&size=5" },
  });
}

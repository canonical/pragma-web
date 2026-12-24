import {
  createActionRunner,
  createDataViewsProvider,
  createSavedViews,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { MachineProvider, MachineProviderConfig } from "./types.js";

/**
 * Build one story's provider over the machines, as an application builds its
 * own: once, while the component that holds it initialises.
 *
 * @param config - The story's source, starting query, navigation, facets,
 * view store and first commands.
 * @returns The provider, which the parts observe.
 */
export default function createStoryProvider({
  source = createMachineSource,
  query,
  prepare,
  navigation,
  facets,
  store,
}: MachineProviderConfig = {}): MachineProvider {
  const made = source();
  const provider = createDataViewsProvider({
    collection: machineCollection,
    source: made,
    // A source that runs actions is given the runner that calls it.
    ...(made.runAction === undefined ? {} : { actions: createActionRunner }),
    ...(navigation === undefined ? {} : { navigation: navigation() }),
    ...(query === undefined ? {} : { initialState: { query } }),
    ...(facets === undefined ? {} : { facets }),
    ...(store === undefined
      ? {}
      : { views: createSavedViews(store), persistor: store }),
  });
  prepare?.(provider);
  return provider;
}

import { createDataViewsProvider } from "@canonical/dataviews-core";
import {
  createMachineSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { MachineProvider, MachineProviderConfig } from "./types.js";

/**
 * Build one story's provider over the machines, as an application builds its
 * own: once, while the component that holds it initialises.
 *
 * @param config - The story's source, starting query, navigation, facets and
 * first commands.
 * @returns The provider, which the parts observe.
 */
export default function createStoryProvider({
  source = createMachineSource,
  query,
  prepare,
  navigation,
  facets,
}: MachineProviderConfig = {}): MachineProvider {
  const provider = createDataViewsProvider({
    collection: machineCollection,
    source: source(),
    ...(navigation === undefined ? {} : { navigation: navigation() }),
    ...(query === undefined ? {} : { initialState: { query } }),
    ...(facets === undefined ? {} : { facets }),
  });
  prepare?.(provider);
  return provider;
}

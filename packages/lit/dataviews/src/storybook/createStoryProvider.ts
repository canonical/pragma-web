import {
  createActionRunner,
  createDataViewsProvider,
  createSavedViews,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { MachineProvider, StoryProviderConfig } from "./types.js";

/**
 * Build one story's provider over the machine collection: its source, the
 * query it starts on, and the commands issued once it is built. Story-only.
 *
 * @param config - How the story's collection is set up.
 * @returns The provider, which the story's parts observe.
 */
export default function createStoryProvider({
  source = createMachineSource,
  query,
  prepare,
  navigation,
  views,
  persistor,
  facets,
}: StoryProviderConfig = {}): MachineProvider {
  const made = source();
  const provider = createDataViewsProvider({
    collection: machineCollection,
    source: made,
    ...(navigation === undefined ? {} : { navigation }),
    // A source that runs actions is given the runner that calls it.
    ...(made.runAction === undefined ? {} : { actions: createActionRunner }),
    ...(views === undefined ? {} : { views: createSavedViews(views) }),
    ...(persistor === undefined ? {} : { persistor }),
    ...(facets === undefined ? {} : { facets }),
    ...(query === undefined ? {} : { initialState: { query } }),
  });
  prepare?.(provider);
  return provider;
}

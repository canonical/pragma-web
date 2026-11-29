import {
  createActionRunner,
  createDataViewsProvider,
  createSavedViews,
} from "@canonical/dataviews-core";
import { useState } from "react";
import createMachineSource from "../createMachineSource.js";
import { machineCollection } from "../fixtures.js";
import type { MachineProvider } from "../types.js";
import type { UseMachineProviderProps } from "./types.js";

/**
 * A provider over a real source, built the way an application builds one:
 * once, in state, and handed to the parts. Nothing here subscribes — the
 * parts observe the provider from their effects, and the ref-count starts
 * its ports on the first of them and stops them on the last.
 */
export default function useMachineProvider(
  ...[
    {
      source = createMachineSource,
      query,
      prepare,
      navigation,
      views,
      persistor,
      facets,
    } = {},
  ]: UseMachineProviderProps
): MachineProvider {
  const [provider] = useState(() => {
    const made = source();
    const built = createDataViewsProvider({
      collection: machineCollection,
      source: made,
      ...(navigation === undefined ? {} : { navigation }),
      ...(views === undefined ? {} : { views: createSavedViews(views) }),
      // A source that runs actions is given the runner that calls it.
      ...(made.runAction === undefined ? {} : { actions: createActionRunner }),
      ...(persistor === undefined ? {} : { persistor }),
      ...(facets === undefined ? {} : { facets }),
      ...(query === undefined ? {} : { initialState: { query } }),
    });
    prepare?.(built);
    return built;
  });
  return provider;
}

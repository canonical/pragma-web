import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
} from "@canonical/dataviews-core";
import { machines, rows } from "../types/api/examples/machines.js";

/** A provider over the example machines, its rows already read. */
export default function createMachineProvider(params = "size=50") {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({ collection: machines, rows }),
    navigation: createMemoryNavigation({ params }),
  });
  provider.refresh();
  return provider;
}

import {
  createActionRunner,
  createDataViewsProvider,
  createSavedViews,
} from "../../src/lib/index.js";
import buildPage from "../buildPage.js";
import createManualSource from "../createManualSource.js";
import type { Machine } from "../examples/index.js";
import { MACHINE_CAPABILITIES, machines } from "./machines.js";
import type { MachineFixture, MachineProviderConfig } from "./types.js";

/**
 * A provider over the machine collection and a manual source. Given `rows`,
 * every request is answered at once with them; otherwise the test delivers
 * through `source.latest().deliver(...)` after the component's effect has
 * observed the provider.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createMachineProvider({
  rows,
  capabilities = MACHINE_CAPABILITIES,
  navigation,
  views,
  persistor,
  initialState,
  ...rest
}: MachineProviderConfig = {}): MachineFixture {
  const source = createManualSource<Machine>({
    ...rest,
    capabilities,
    ...(rows === undefined ? {} : { answer: () => buildPage(rows) }),
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source: source.source,
    ...(navigation === undefined ? {} : { navigation }),
    ...(views === undefined ? {} : { views: createSavedViews(views) }),
    // A source that runs actions is given the runner that calls it.
    ...(rest.runAction === undefined ? {} : { actions: createActionRunner }),
    ...(persistor === undefined ? {} : { persistor }),
    ...(initialState === undefined ? {} : { initialState }),
  });
  return { provider, collection: machines, source };
}

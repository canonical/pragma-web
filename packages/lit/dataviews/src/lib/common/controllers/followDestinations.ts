import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
import { watchDestinations } from "@canonical/dataviews-core/bindings";
import type { ReactiveControllerHost } from "lit";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";

/**
 * Draw a host again when what its provider's addresses are spelled from
 * moves: the navigation's other parameters change without the query.
 *
 * @param host - The element whose links and GET forms spell an address.
 * @param readProvider - Reads the provider in force; undefined while the host
 * waits for one.
 */
export default function followDestinations(
  host: ReactiveControllerHost,
  readProvider: () => AnyDataViewsProvider | undefined,
): void {
  let watched:
    | {
        readonly provider: AnyDataViewsProvider;
        readonly channel: ReturnType<typeof watchDestinations>;
      }
    | undefined;
  new DataViewsValueController(host, () => {
    const provider = readProvider();
    if (provider === undefined) {
      return undefined;
    }
    if (watched?.provider !== provider) {
      watched = { provider, channel: watchDestinations(provider) };
    }
    return watched.channel;
  });
}

import type { ReadonlyChannel } from "../observable/index.js";
import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsStore } from "../store/index.js";
import readProviderHost from "./readProviderHost.js";
import type { DataViewsProvider } from "./types.js";

/**
 * A count that ticks when an address may have changed though the query did
 * not: a saved view opened, or another parameter of the address moved. What
 * draws destinations reads them again on each tick. A notification that
 * leaves both as they were ticks nothing.
 *
 * @note Impure: each subscription follows the open view and the navigation
 * adapter until released.
 *
 * @param owner - The provider the addresses are spelled over, or its store.
 * @returns The count.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function watchDestinations<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  owner: DataViewsProvider<TFields, TRow> | DataViewsStore<TRow>,
): ReadonlyChannel<number> {
  const { navigation, view } = readProviderHost(owner);
  const readInputs = (): string =>
    `${view.get() ?? ""}\u0000${navigation.read().toString()}`;
  let seen = readInputs();
  let ticks = 0;
  // Compared as it is read, so a move nobody was subscribed for counts too.
  const readTicks = (): number => {
    const inputs = readInputs();
    if (inputs !== seen) {
      seen = inputs;
      ticks += 1;
    }
    return ticks;
  };
  return {
    get: readTicks,
    subscribe: (listener) => {
      let heard = readTicks();
      const hear = (): void => {
        const now = readTicks();
        if (now === heard) return;
        heard = now;
        listener();
      };
      const stopView = view.subscribe(hear);
      try {
        const stopNavigation = navigation.subscribe(hear);
        return () => {
          stopView();
          stopNavigation();
        };
      } catch (error) {
        // An adapter that refuses leaves nothing subscribed.
        stopView();
        throw error;
      }
    },
  };
}

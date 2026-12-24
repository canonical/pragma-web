import type { DataViewsStore, ResetConfig } from "@canonical/dataviews-core";
import { watchDestinations } from "@canonical/dataviews-core/bindings";
import { readChannel } from "../reactivity/index.js";
import type { DataViewsReset } from "./types.js";

/**
 * What a reset would do. The control over it is the application's. Called while
 * a component initialises.
 *
 * @param getStore - Reads the store, so that it may change.
 * @param getConfig - Reads what to reset, and where to land; everything, to
 * where the provider started, when left out.
 * @returns The reset, live: whether it would change anything, where it leads
 * and the command.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default function useReset<TRow extends object>(
  getStore: () => DataViewsStore<TRow>,
  getConfig?: () => ResetConfig | undefined,
): DataViewsReset {
  const store = $derived(getStore());
  // The address's other parameters move the link without the query moving.
  const destinations = $derived(watchDestinations(store));
  /** Read again whenever the query or the preferences move. */
  const follow = (): void => {
    readChannel(store.query.state);
    readChannel(store.preferences.state);
  };
  return {
    get resettable() {
      follow();
      return store.listChanges(getConfig?.()).length > 0;
    },
    get href() {
      follow();
      readChannel(destinations);
      return store.spellResetHref(getConfig?.());
    },
    reset: () => store.reset(getConfig?.()),
  };
}

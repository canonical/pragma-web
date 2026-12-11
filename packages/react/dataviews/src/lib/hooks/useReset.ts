import type {
  DataViewsStore,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
} from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { useCallback, useMemo } from "react";
import type { UseResetProps, UseResetResult } from "./types.js";
import useDataViewsValue from "./useDataViewsValue.js";
import useStableValue from "./useStableValue.js";

/** Whether two configs spell the same reset. */
const isSameConfig = (
  held: ResetConfig | undefined,
  next: ResetConfig | undefined,
): boolean => spellConfig(held) === spellConfig(next);

/**
 * A config's spelling: its paths sorted, bare when it names none, and the
 * query of its `to`, the initial state when it has none.
 */
const spellConfig = (config: ResetConfig | undefined): string => {
  const at = config?.at;
  const paths =
    at === undefined ? null : [...(typeof at === "string" ? [at] : at)].sort();
  const to = config?.to;
  return JSON.stringify([paths, to === undefined ? null : (to.query ?? "")]);
};

/**
 * One value read over the query and the preferences, which hold everything
 * a reset reads, and over any other sources it names.
 */
const readOverStore = <T, TRow extends object>(
  store: DataViewsStore<TRow>,
  get: () => T,
  ...others: readonly Pick<ReadonlyChannel<unknown>, "subscribe">[]
): ReadonlyChannel<T> => ({
  get,
  subscribe: (listener) => {
    const leave = [store.query.state, store.preferences.state, ...others].map(
      (source) => source.subscribe(listener),
    );
    return () => {
      for (const stop of leave) {
        stop();
      }
    };
  },
});

/**
 * Read whether a reset would change anything, with the reset and the
 * adapter's href of where it lands, null without one; a render follows
 * `resettable` only when it flips.
 *
 * `import { useReset } from "@canonical/dataviews-react";`
 *
 * @note Impure: subscribes to the store's query and preferences, and to the
 * navigation adapter.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function useReset<TRow extends object = RowRecord>(
  ...[store, options]: UseResetProps<TRow>
): UseResetResult {
  // Held while spelled the same: the config of the render that spelled it
  // means what every later spelling of it means.
  const config = useStableValue(options, isSameConfig);
  const resettableChannel = useMemo(
    () => readOverStore(store, () => store.listChanges(config).length > 0),
    [store, config],
  );
  // The adapter's other parameters move the href without the query moving.
  const hrefChannel = useMemo(() => {
    const host = readProviderHost(store);
    return readOverStore(
      store,
      () => host.spellResetHref(config),
      host.navigation,
    );
  }, [store, config]);
  const resettable = useDataViewsValue(resettableChannel);
  const href = useDataViewsValue(hrefChannel);
  const reset = useCallback(() => store.reset(config), [store, config]);
  return useMemo(
    () => ({ resettable, reset, href }),
    [resettable, reset, href],
  );
}

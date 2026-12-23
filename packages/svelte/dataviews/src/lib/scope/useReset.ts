import type { DataViewsStore, ResetConfig } from "@canonical/dataviews-core";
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
declare function useReset<TRow extends object>(
  getStore: () => DataViewsStore<TRow>,
  getConfig?: () => ResetConfig | undefined,
): DataViewsReset;

export default useReset;

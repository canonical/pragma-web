import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { DataViewsValue } from "./types.js";

/**
 * Follow one channel of a provider, told only when what `select` reads from it
 * changes. Called while a component initialises.
 *
 * @param getChannel - Reads the channel, so that it may change.
 * @param options - `select` reads a part of the value, and `isEqual` says
 * whether two of them say the same; `Object.is` by default.
 * @returns The value, live, at `current`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function useDataViewsValue<TValue>(
  getChannel: () => ReadonlyChannel<TValue>,
  options?: {
    readonly select?: undefined;
    readonly isEqual?:
      | ((previous: TValue, next: TValue) => boolean)
      | undefined;
  },
): DataViewsValue<TValue>;
declare function useDataViewsValue<TValue, TSelected>(
  getChannel: () => ReadonlyChannel<TValue>,
  options: {
    readonly select: (value: TValue) => TSelected;
    readonly isEqual?:
      | ((previous: TSelected, next: TSelected) => boolean)
      | undefined;
  },
): DataViewsValue<TSelected>;

export default useDataViewsValue;

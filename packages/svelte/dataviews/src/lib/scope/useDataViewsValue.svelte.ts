import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { readChannel } from "../reactivity/index.js";
import type { DataViewsValue } from "./types.js";

/** The whole value: what a call without `select` reads. */
const selectWhole = (value: unknown): unknown => value;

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
function useDataViewsValue<TValue>(
  getChannel: () => ReadonlyChannel<TValue>,
  options?: {
    readonly select?: undefined;
    readonly isEqual?:
      | ((previous: TValue, next: TValue) => boolean)
      | undefined;
  },
): DataViewsValue<TValue>;
function useDataViewsValue<TValue, TSelected>(
  getChannel: () => ReadonlyChannel<TValue>,
  options: {
    readonly select: (value: TValue) => TSelected;
    readonly isEqual?:
      | ((previous: TSelected, next: TSelected) => boolean)
      | undefined;
  },
): DataViewsValue<TSelected>;
function useDataViewsValue(
  getChannel: () => ReadonlyChannel<unknown>,
  options: {
    readonly select?: ((value: unknown) => unknown) | undefined;
    readonly isEqual?:
      | ((previous: unknown, next: unknown) => boolean)
      | undefined;
  } = {},
): DataViewsValue<unknown> {
  // The value last handed out: one that says the same is handed out again,
  // so whoever reads `current` is told of nothing.
  let held: { readonly value: unknown } | null = null;
  const current = $derived.by(() => {
    const { select = selectWhole, isEqual = Object.is } = options;
    const next = select(readChannel(getChannel()));
    if (held === null || !isEqual(held.value, next)) held = { value: next };
    return held.value;
  });
  return {
    get current() {
      return current;
    },
  };
}

export default useDataViewsValue;

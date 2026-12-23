import type { ReadonlyChannel } from "@canonical/dataviews-core";
import readChannel from "./readChannel.js";

/** What the reader selects from a channel, and when two selections are one. */
export type UseDataViewsValueOptions<TValue, TSelected> = {
  readonly select?: (value: TValue) => TSelected;
  readonly isEqual?: (previous: TSelected, next: TSelected) => boolean;
};

/** A read-only reactive reference to what a channel says now. */
export type DataViewsValue<TSelected> = { readonly current: TSelected };

/**
 * Read one channel of the core as a reactive reference. The channel is given
 * by an accessor, so a component whose provider is replaced follows it.
 */
export default function useDataViewsValue<TValue, TSelected = TValue>(
  getChannel: () => ReadonlyChannel<TValue>,
  {
    select = (value) => value as unknown as TSelected,
    isEqual = Object.is,
  }: UseDataViewsValueOptions<TValue, TSelected> = {},
): DataViewsValue<TSelected> {
  let held: { readonly value: TSelected } | null = null;
  const current = $derived.by(() => {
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

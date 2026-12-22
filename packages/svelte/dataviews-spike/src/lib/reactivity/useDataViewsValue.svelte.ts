import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { createSubscriber } from "svelte/reactivity";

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
 *
 * Nothing is copied into state: the value is derived from `channel.get()`,
 * and the subscription only says when to derive it again. It lasts as long as
 * an effect or the markup reads `current`; a server render subscribes to
 * nothing.
 */
export default function useDataViewsValue<TValue, TSelected = TValue>(
  getChannel: () => ReadonlyChannel<TValue>,
  {
    select = (value) => value as unknown as TSelected,
    isEqual = Object.is,
  }: UseDataViewsValueOptions<TValue, TSelected> = {},
): DataViewsValue<TSelected> {
  const channel = $derived(getChannel());
  const subscribe = $derived.by(() => {
    const { subscribe: listen } = channel;
    return createSubscriber((update) => listen(update));
  });
  let held: { readonly value: TSelected } | null = null;
  const current = $derived.by(() => {
    subscribe();
    const next = select(channel.get());
    if (held === null || !isEqual(held.value, next)) {
      held = { value: next };
    }
    return held.value;
  });
  return {
    get current() {
      return current;
    },
  };
}

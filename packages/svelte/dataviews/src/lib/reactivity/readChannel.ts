import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { createSubscriber } from "svelte/reactivity";

/** One subscription for each channel, shared by every reader on the page. */
const subscriptions = new WeakMap<object, () => void>();

/**
 * Read what a channel of the core says now. Read in markup, in a `$derived`
 * or in an effect, it is read again when the channel publishes. Nothing is
 * copied, and a server subscribes to nothing.
 *
 * @param channel - Any channel of a provider, a machine or a row.
 * @returns The channel's value, the core's own object.
 */
export default function readChannel<TValue>(
  channel: ReadonlyChannel<TValue>,
): TValue {
  let subscribe = subscriptions.get(channel);
  if (subscribe === undefined) {
    subscribe = createSubscriber((update) => channel.subscribe(update));
    subscriptions.set(channel, subscribe);
  }
  subscribe();
  return channel.get();
}

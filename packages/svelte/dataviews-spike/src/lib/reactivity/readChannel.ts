import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { createSubscriber } from "svelte/reactivity";

/** One subscription per channel, shared by every reader of the page. */
const subscribers = new WeakMap<object, () => void>();

/**
 * What a channel says now, tracked by the effect, derived or markup that
 * reads it. It keeps no copy: the value stays the core's.
 */
export default function readChannel<T>(channel: ReadonlyChannel<T>): T {
  let subscribe = subscribers.get(channel);
  if (subscribe === undefined) {
    subscribe = createSubscriber((update) => channel.subscribe(update));
    subscribers.set(channel, subscribe);
  }
  subscribe();
  return channel.get();
}

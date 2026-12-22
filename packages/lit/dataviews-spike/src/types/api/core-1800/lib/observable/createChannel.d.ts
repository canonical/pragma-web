import type { Channel, ChannelConfig } from "./types.js";
/**
 * Create an observation channel.
 *
 * @note Impure: holds the current value and notifies its subscribers.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createChannel<T>(initial: T, config?: ChannelConfig<T>): Channel<T>;

import type { DataViewsStore } from "../store/index.js";
import type { ProviderStoreConfig } from "./types.js";
/**
 * Create a provider's store: one channel per group, projected from the
 * parts it reads, and its commands, each run as one commit.
 *
 * @note Impure: subscribes to the parts it projects for as long as the
 * provider lives, and publishes each commit.
 */
export default function createProviderStore<TRow extends object>(config: ProviderStoreConfig<TRow>): DataViewsStore<TRow>;

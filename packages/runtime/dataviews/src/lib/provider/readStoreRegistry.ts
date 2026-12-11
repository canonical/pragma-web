/**
 * The registry pairing each provider's store with the provider's host,
 * apart from the providers' own, so a store never passes for a provider.
 * Held weakly, as the providers' registry is.
 */
const STORE_HOSTS = new WeakMap<object, unknown>();

/**
 * Read the registry pairing each provider's store with its host: the same
 * map on every call.
 *
 * @note Impure: the registry is module state that registering a provider
 * writes.
 */
export default function readStoreRegistry(): WeakMap<object, unknown> {
  return STORE_HOSTS;
}

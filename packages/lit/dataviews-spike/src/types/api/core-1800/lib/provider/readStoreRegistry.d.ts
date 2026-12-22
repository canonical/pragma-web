/**
 * Read the registry pairing each provider's store with its host: the same
 * map on every call.
 *
 * @note Impure: the registry is module state that registering a provider
 * writes.
 */
export default function readStoreRegistry(): WeakMap<object, unknown>;

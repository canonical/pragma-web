/**
 * Read the registry pairing each provider with its host: the same map on
 * every call. A host is read back at the type of the provider it was
 * registered with.
 *
 * @note Impure: the registry is module state that registering a provider
 * writes.
 */
export default function readProviderRegistry(): WeakMap<object, unknown>;

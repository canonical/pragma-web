import type { Persistor } from "./types.js";
/**
 * Create a persistor in memory for the session, the provider's default:
 * it knows no views and starts empty.
 *
 * @note Impure by design: the persistor is the memory the preferences live in.
 */
export default function createMemoryPersistor(): Persistor;

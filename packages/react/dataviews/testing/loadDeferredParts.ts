import { readPartRegistry } from "../src/lib/utils/index.js";

/**
 * Load every part defined so far, so each draws at once, as in a page whose
 * chunks are cached.
 *
 * @returns Settles once every part has loaded or failed.
 * @note Impure: loads every part in the page's shared registry.
 */
export default async function loadDeferredParts(): Promise<void> {
  await Promise.all([...readPartRegistry().parts].map((part) => part.load()));
}

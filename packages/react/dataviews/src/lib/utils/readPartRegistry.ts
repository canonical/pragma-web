import type { PartRegistry } from "./types.js";

/** The one registry, shared by every deferred part in the page. */
const registry: PartRegistry = { parts: new Set(), gate: null };

/**
 * The registry of parts loaded after hydration: what `deferPart` adds to,
 * and what the testing hold gates.
 *
 * @note Impure: answers state shared across the page.
 */
export default function readPartRegistry(): PartRegistry {
  return registry;
}

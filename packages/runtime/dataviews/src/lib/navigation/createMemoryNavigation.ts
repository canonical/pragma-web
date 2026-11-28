import type { MemoryNavigation, MemoryNavigationConfig } from "./types.js";

/**
 * Create a memory adapter: a history stack of its own, which `back` and
 * `forward` step through. It spells no URL. Declared only; it throws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createMemoryNavigation(
  _config: MemoryNavigationConfig = {},
): MemoryNavigation {
  throw new Error("createMemoryNavigation is declared, not built yet.");
}

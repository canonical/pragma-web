import type { MemoryNavigation, MemoryNavigationConfig } from "./types.js";
/**
 * Create a memory navigation adapter, the provider's default: a history
 * stack of its own, stepped by `back` and `forward`, and no `spellHref`.
 *
 * @note Impure: holds its stack and notifies its subscribers.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createMemoryNavigation(config?: MemoryNavigationConfig): MemoryNavigation;

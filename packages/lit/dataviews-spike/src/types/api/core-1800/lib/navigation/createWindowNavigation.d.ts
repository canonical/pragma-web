import type { NavigationAdapter, WindowNavigationConfig } from "./types.js";
/**
 * Create a navigation adapter over a host platform surface, a router's for
 * example, or the browser's frame when none is given; `spellHref` spells
 * the current path with the parameters.
 *
 * @note Impure by design: reads and navigates the platform's history and
 * subscribes to its navigations.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createWindowNavigation(config?: WindowNavigationConfig): NavigationAdapter;

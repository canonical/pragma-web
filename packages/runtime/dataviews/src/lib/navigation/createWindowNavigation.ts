import type { NavigationAdapter, WindowNavigationConfig } from "./types.js";

/**
 * Create a window adapter over a platform, or the browser's frame: it
 * spells the current path with the parameters. Declared only; it throws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createWindowNavigation(
  _config: WindowNavigationConfig = {},
): NavigationAdapter {
  throw new Error("createWindowNavigation is declared, not built yet.");
}

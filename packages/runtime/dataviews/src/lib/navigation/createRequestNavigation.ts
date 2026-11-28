import type { NavigationAdapter, RequestNavigationConfig } from "./types.js";

/**
 * Create a request adapter, for a server render: it reads the request's
 * parameters and spells hrefs against its path. Declared only; it throws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createRequestNavigation(
  _config: RequestNavigationConfig,
): NavigationAdapter {
  throw new Error("createRequestNavigation is declared, not built yet.");
}

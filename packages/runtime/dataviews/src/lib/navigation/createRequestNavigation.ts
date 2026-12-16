import resolveUrl from "./resolveUrl.js";
import spellPath from "./spellPath.js";
import type { NavigationAdapter, RequestNavigationConfig } from "./types.js";

/**
 * Create a navigation adapter for a server render: it reads the request's
 * parameters, spells hrefs against its path, throws on `navigate` and
 * never notifies.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createRequestNavigation(
  config: RequestNavigationConfig,
): NavigationAdapter {
  const url = resolveUrl(config.url);
  return {
    read: () => new URLSearchParams(url.search),
    navigate(): void {
      throw new Error("a server render never navigates");
    },
    subscribe: () => () => {},
    spellHref: (params) => spellPath(url.pathname, params),
  };
}

import createFramePlatform from "./createFramePlatform.js";
import resolveUrl from "./resolveUrl.js";
import spellPath from "./spellPath.js";
import type {
  NavigateOptions,
  NavigationAdapter,
  WindowNavigationConfig,
} from "./types.js";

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
export default function createWindowNavigation(
  config: WindowNavigationConfig = {},
): NavigationAdapter {
  const platform = config.platform ?? createFramePlatform();
  const readUrl = (): URL => resolveUrl(platform.getLocation());
  return {
    read(): URLSearchParams {
      return new URLSearchParams(readUrl().search);
    },
    navigate(params: URLSearchParams, options: NavigateOptions): void {
      const current = readUrl();
      platform.navigate(
        `${spellPath(current.pathname, params)}${current.hash}`,
        {
          replace: options.history === "replace",
        },
      );
    },
    subscribe(listener: () => void): () => void {
      return platform.subscribe(() => {
        listener();
      });
    },
    spellHref: (params) => spellPath(readUrl().pathname, params),
  };
}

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
 * A navigation the platform tells of before the address moved is heard once
 * it landed, and never if it was cancelled or overtaken. Such a move to
 * another page is not heard. The page is the one subscribed on, so a part
 * first mounted on another page does not follow Back to its own.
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
          keepsQuery: options.keepsQuery,
        },
      );
    },
    subscribe(listener: () => void): () => void {
      /** The page this was subscribed on, followed again from any other. */
      const home = readUrl().pathname;
      let released = false;
      const release = platform.subscribe((location, moved) => {
        if (moved === undefined) {
          listener();
          return;
        }
        // Told early: the address still names the page being left.
        const standing = readUrl();
        const { pathname } = new URL(location, standing);
        if (pathname !== standing.pathname && pathname !== home) return;
        void moved.then((landed) => {
          if (landed && !released) listener();
        });
      });
      return () => {
        released = true;
        release();
      };
    },
    spellHref: (params) => spellPath(readUrl().pathname, params),
  };
}

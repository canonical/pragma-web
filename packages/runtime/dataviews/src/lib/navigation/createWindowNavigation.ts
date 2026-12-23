import createFramePlatform from "./createFramePlatform.js";
import readNavigationFrame from "./readNavigationFrame.js";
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
 * Under the browser's Navigation API one rule holds: the address is the one
 * the browser's current entry names, and `location` may lag behind it. A
 * navigation a platform tells of as it begins, as a router does, is heard
 * once it landed. Until `location` catches up nothing is written, since a
 * write would cut the navigation off: the listener is then told, and the
 * address wins over what was written meanwhile.
 *
 * A move to another page is not heard. The page is the one subscribed on,
 * so a part first mounted on another page does not follow Back to its own.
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
  /** The address of the browser's current entry, where `location` lags
   * behind it, as it does in Firefox for a moment of each Back. */
  const readUrlAhead = (): URL | null => {
    const frame = readNavigationFrame();
    const entry = frame?.navigation.transition
      ? frame.navigation.currentEntry?.url
      : null;
    return entry && entry !== frame?.location.href ? new URL(entry) : null;
  };
  const readUrl = (): URL =>
    readUrlAhead() ?? resolveUrl(platform.getLocation());
  return {
    read(): URLSearchParams {
      return new URLSearchParams(readUrl().search);
    },
    navigate(params: URLSearchParams, options: NavigateOptions): void {
      if (readUrlAhead() !== null) return;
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
      const frame = readNavigationFrame();
      // Without the Navigation API no platform tells of a move early.
      if (frame === null) {
        return platform.subscribe(() => {
          listener();
        });
      }
      /** The page this was subscribed on, followed again from any other. */
      const home = readUrl().pathname;
      /** Where the address is to land before the listener is told. */
      let awaited = readUrlAhead()?.href ?? null;
      const release = platform.subscribe((location) => {
        const standing = readUrl();
        const target = new URL(location, standing);
        awaited = null;
        if (target.href === standing.href) {
          listener();
        } else if (
          target.pathname === standing.pathname ||
          target.pathname === home
        ) {
          awaited = target.href;
        }
      });
      const handleMove = (): void => {
        if (readUrl().href !== awaited) return;
        awaited = null;
        listener();
      };
      frame.navigation.addEventListener("currententrychange", handleMove);
      return () => {
        frame.navigation.removeEventListener("currententrychange", handleMove);
        release();
      };
    },
    spellHref: (params) => spellPath(readUrl().pathname, params),
  };
}

/**
 * The `./kit` entry, for SvelteKit 3: the one place `$app/*` is imported. The
 * package names `@sveltejs/kit` `^3` as an optional peer for it.
 */
import type {
  LoadedAnswer,
  LoadedSource,
  NavigationAdapter,
  SourceCapabilities,
} from "@canonical/dataviews-core";

export type KitNavigationConfig = {
  /**
   * Move the address without running `load` again, for a page whose source
   * fetches. Left out, `load` runs on every move and is the one that fetches.
   */
  readonly shallow?: boolean | undefined;
};

/**
 * The address as SvelteKit moves it, on the server and in the browser. Call it
 * while a component initialises. Providers that share an address may each have
 * an adapter of their own.
 */
export type UseKitNavigation = (
  config?: KitNavigationConfig,
) => NavigationAdapter;

export declare const useKitNavigation: UseKitNavigation;

export type KitLoadedSourceConfig = {
  /** What the server can do with a query. Anything left out is refused. */
  readonly capabilities: SourceCapabilities;
};

/**
 * What the page's `load` answers, as a source: each answer goes to the table,
 * and a refresh runs `load` again. Call it while a component initialises, with
 * a function, so that it follows the page's data.
 */
export type UseLoadedSource = <TRow extends object>(
  readLoaded: () => LoadedAnswer<TRow>,
  config: KitLoadedSourceConfig,
) => LoadedSource<TRow>;

export declare const useLoadedSource: UseLoadedSource;

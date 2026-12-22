/**
 * The `./kit` entry, for SvelteKit 3: the one place `$app/*` is imported. The
 * package names `@sveltejs/kit` `^3` as an optional peer for it.
 */
import type { NavigationAdapter } from "@canonical/dataviews-core";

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

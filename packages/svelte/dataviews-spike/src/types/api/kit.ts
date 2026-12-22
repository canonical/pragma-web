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
  readonly shallow?: boolean;
};

/**
 * The address as SvelteKit moves it, on the server and in the browser. Call it
 * while a component initialises.
 */
export type CreateKitNavigation = (
  config?: KitNavigationConfig,
) => NavigationAdapter;

export declare const createKitNavigation: CreateKitNavigation;

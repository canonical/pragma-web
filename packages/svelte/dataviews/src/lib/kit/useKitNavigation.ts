import type { NavigationAdapter } from "@canonical/dataviews-core";

/**
 * The address as SvelteKit moves it, on the server and in the browser. Called
 * while a component initialises. Providers that share an address may each have
 * an adapter of their own.
 *
 * @returns What a provider takes as `navigation`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function useKitNavigation(): NavigationAdapter;

export default useKitNavigation;

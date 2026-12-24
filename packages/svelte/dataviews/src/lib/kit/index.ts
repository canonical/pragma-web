/**
 * The SvelteKit 3 adapters: the one entry that imports `$app`, and the only
 * reason `@sveltejs/kit` is a peer. Nothing else in the package reaches it.
 *
 * @packageDocumentation
 */

export { default as useKitNavigation } from "./useKitNavigation.svelte.js";
export { default as useLoadedSource } from "./useLoadedSource.svelte.js";

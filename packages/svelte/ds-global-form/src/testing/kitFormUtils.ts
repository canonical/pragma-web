import type { KitFormUtils } from "./types.js";

// Held in a variable so that the type checker does not look for the module's
// declarations, which SvelteKit does not ship for it.
const formUtilsPath =
  "../../node_modules/@sveltejs/kit/src/runtime/form-utils.js";

/**
 * The form module SvelteKit builds a remote form's `fields` with. The package
 * does not export it, so it is loaded by path: the tests then check the names
 * and values SvelteKit itself gives, without a SvelteKit app or server.
 */
export default (await import(/* @vite-ignore */ formUtilsPath)) as KitFormUtils;

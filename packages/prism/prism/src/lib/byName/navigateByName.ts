import type { NavigateByName, ParamsByName } from "./types.js";

/**
 * Navigate to a route the engine names only at run time, as `LinkByName`
 * links to one: the router's types cannot check the name.
 *
 * @note Impure: starts a navigation.
 */
export default function navigateByName(
  router: { readonly navigate: unknown },
  name: string,
  params: ParamsByName,
): void {
  (router.navigate as NavigateByName).call(router, name, { params });
}

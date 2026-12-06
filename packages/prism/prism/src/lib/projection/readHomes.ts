import type { RouteMap } from "@canonical/router-core";
import { readMeta } from "../lens/index.js";

/**
 * The home routes of a site, by the class each one shows: the routes whose
 * `meta.home` names a class.
 *
 * @throws When a home route does not take a `:uri` param, or when two
 *   routes claim the same class: both are mistakes in the site's route
 *   table, found on the first render.
 */
export default function readHomes(
  routes: RouteMap,
): ReadonlyMap<string, string> {
  const homes = new Map<string, string>();

  for (const [name, route] of Object.entries(routes)) {
    const home = readMeta(route).home;

    if (home === undefined) continue;

    if (!/(^|\/):uri(\/|$)/.test(route.url)) {
      throw new Error(
        `route "${name}" is home to "${home}" but takes no :uri param (${route.url})`,
      );
    }

    const owner = homes.get(home);

    if (owner !== undefined) {
      throw new Error(
        `class "${home}" is claimed by both "${owner}" and "${name}"`,
      );
    }

    homes.set(home, name);
  }

  return homes;
}

import type { RouteMap } from "@canonical/router-core";
import { readMeta } from "../lens/index.js";

/** The home routes of each route table read so far, read once each. */
const read = new WeakMap<RouteMap, ReadonlyMap<string, string>>();

/** The names of a route URL's params, in order. */
function paramsOf(url: string): readonly string[] {
  return [...url.matchAll(/:([A-Za-z_$][\w$]*)/g)].map(
    ([, name]) => name ?? "",
  );
}

/**
 * The home routes of a site, by the class each one shows: the routes whose
 * `meta.home` names a class. Read once per route table, however many
 * projections ask.
 *
 * @throws When a home route takes any param but `:uri`, or when two routes
 *   claim the same class: both are mistakes in the site's route table,
 *   found on the first render.
 */
export default function readHomes(
  routes: RouteMap,
): ReadonlyMap<string, string> {
  const cached = read.get(routes);

  if (cached) return cached;

  const homes = new Map<string, string>();

  for (const [name, route] of Object.entries(routes)) {
    const home = readMeta(route).home;

    if (home === undefined) continue;

    const params = paramsOf(route.url);

    if (params.length !== 1 || params[0] !== "uri") {
      throw new Error(
        `route "${name}" is home to "${home}" but must take exactly one param, :uri (${route.url})`,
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

  read.set(routes, homes);

  return homes;
}

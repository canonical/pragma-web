import type { AnyRoute, RouteMap, Router } from "@canonical/router-core";
import type { LensEntry, PrismRouteMeta } from "./types.js";

/** The Prism part of a route's meta, whatever meta type the site declared. */
export function readMeta(route: AnyRoute | undefined): PrismRouteMeta {
  return (route?.meta ?? {}) as PrismRouteMeta;
}

/**
 * Read the lenses named by `items`, in that order, from the router's routes.
 *
 * @throws When a name is not a route without parameters carrying
 *   `meta.lens`, or when two lenses claim the same shortcut: both are
 *   mistakes in the site's route table, found on the first render.
 */
export function readLenses(
  router: Router<RouteMap, AnyRoute | undefined>,
  items: readonly string[],
): readonly LensEntry[] {
  const claimed = new Map<string, string>();

  return items.map((name) => {
    const route = router.routes[name];
    const lens = readMeta(route).lens;

    if (!route || !lens) {
      throw new Error(`route "${name}" is not a lens: it has no meta.lens`);
    }

    if (route.url.includes(":")) {
      throw new Error(
        `lens "${name}" takes params (${route.url}); a lens is its list route`,
      );
    }

    if (lens.shortcut !== undefined) {
      const owner = claimed.get(lens.shortcut);

      if (owner !== undefined) {
        throw new Error(
          `shortcut "${lens.shortcut}" is claimed by both "${owner}" and "${name}"`,
        );
      }

      claimed.set(lens.shortcut, name);
    }

    return { ...lens, name, href: router.buildPath(name) };
  });
}

/**
 * The name of the lens the current page belongs to: the matched route's
 * `meta.lensOf`, or the matched route itself.
 */
export function readCurrentLens(
  router: Router<RouteMap, AnyRoute | undefined>,
  matchedName: string | undefined,
): string | undefined {
  if (matchedName === undefined) return undefined;

  return readMeta(router.routes[matchedName]).lensOf ?? matchedName;
}

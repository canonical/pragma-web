import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { isValidElement } from "react";
import { PALETTE_KEY } from "./constants.js";
import type { Lens, LensEntry } from "./types.js";

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

/**
 * The `meta.lens` of a route, read whatever meta type the site declared.
 *
 * @throws When `meta.lens` is there but is not a lens.
 */
function parseLens(name: string, route: AnyRoute): Lens | undefined {
  const lens: unknown = isRecord(route.meta) ? route.meta.lens : undefined;

  if (lens === undefined) return undefined;

  if (
    !isRecord(lens) ||
    typeof lens.label !== "string" ||
    typeof lens.order !== "number" ||
    !Number.isFinite(lens.order) ||
    (lens.icon !== undefined && !isValidElement(lens.icon)) ||
    (lens.shortcut !== undefined && typeof lens.shortcut !== "string")
  ) {
    throw new Error(
      `route "${name}" has a meta.lens without a label and an order`,
    );
  }

  return {
    label: lens.label,
    order: lens.order,
    ...(isValidElement(lens.icon) ? { icon: lens.icon } : {}),
    ...(typeof lens.shortcut === "string" ? { shortcut: lens.shortcut } : {}),
  };
}

/** The `meta.lensOf` of a route, read whatever meta type the site declared. */
export function readLensOf(route: AnyRoute | undefined): string | undefined {
  const lensOf: unknown = isRecord(route?.meta) ? route.meta.lensOf : undefined;

  return typeof lensOf === "string" ? lensOf : undefined;
}

/**
 * Whether a route's address takes parameters (a segment starting with `:`)
 * or a wildcard; a colon inside a segment is a literal.
 */
function takesParams(url: string): boolean {
  return /(^|\/):|\*/.test(url);
}

const cache = new WeakMap<RouteMap, readonly (Lens & { name: string })[]>();

/**
 * The site's lenses, read and checked once per route table: every route
 * carrying `meta.lens`, in the order the lenses state.
 *
 * @throws On a mistake in the route table, so the site fails on its first
 *   render or request rather than drawing a wrong navigation: a malformed
 *   `meta.lens`; a lens whose list route takes parameters; two lenses in one
 *   place or on one shortcut; a shortcut on the palette's key; a `lensOf`
 *   that names no lens.
 */
export function checkLenses(
  routes: RouteMap,
): readonly (Lens & { readonly name: string })[] {
  const cached = cache.get(routes);
  if (cached) return cached;

  const lenses: (Lens & { name: string })[] = [];

  for (const [name, route] of Object.entries(routes)) {
    const lens = parseLens(name, route);
    if (!lens) continue;

    if (takesParams(route.url)) {
      throw new Error(
        `lens "${name}" takes params (${route.url}); a lens is its list route`,
      );
    }

    if (lens.shortcut === PALETTE_KEY) {
      throw new Error(
        `lens "${name}" claims "${PALETTE_KEY}", the command palette's key`,
      );
    }

    for (const other of lenses) {
      if (other.order === lens.order) {
        throw new Error(
          `lenses "${other.name}" and "${name}" share the order ${lens.order}`,
        );
      }
      if (lens.shortcut !== undefined && other.shortcut === lens.shortcut) {
        throw new Error(
          `shortcut "${lens.shortcut}" is claimed by both "${other.name}" and "${name}"`,
        );
      }
    }

    lenses.push({ ...lens, name });
  }

  for (const [name, route] of Object.entries(routes)) {
    const lensOf = readLensOf(route);

    if (lensOf !== undefined && !lenses.some((lens) => lens.name === lensOf)) {
      throw new Error(
        `route "${name}" names "${lensOf}" in meta.lensOf, which is not a lens`,
      );
    }
  }

  lenses.sort((left, right) => left.order - right.order);
  cache.set(routes, lenses);

  return lenses;
}

/**
 * The site's lenses with their addresses, built by the caller's router: the
 * checked list is cached by route table, the addresses are not.
 */
export function readLenses(
  routes: RouteMap,
  buildPath: (name: string) => string,
): readonly LensEntry[] {
  return checkLenses(routes).map((lens) => ({
    ...lens,
    href: buildPath(lens.name),
  }));
}

/**
 * The name of the lens the current page belongs to: the matched route's
 * `meta.lensOf`, or the matched route itself.
 */
export function readCurrentLens(
  routes: RouteMap,
  matchedName: string | undefined,
): string | undefined {
  if (matchedName === undefined) return undefined;

  return readLensOf(routes[matchedName]) ?? matchedName;
}

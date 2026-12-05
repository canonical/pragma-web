import type { AnyWrapper, GroupedRouteMap, RouteMap } from "./types.js";

/**
 * Prepend a wrapper annotation to every route in a named route record.
 *
 * Each route keeps its name, so the result spreads straight into the app's
 * route map. An object literal needs no `as const`: its keys and route types
 * are inferred as written. Symbol keys are dropped. The call is pure: it
 * returns new route objects and leaves the input record and its routes
 * untouched.
 */
export default function group<
  TWrapper extends AnyWrapper,
  TRoutes extends RouteMap,
>(nextWrapper: TWrapper, routes: TRoutes): GroupedRouteMap<TWrapper, TRoutes>;
export default function group(
  nextWrapper: AnyWrapper,
  routes: RouteMap,
): unknown {
  return Object.fromEntries(
    Object.entries(routes).map(([name, currentRoute]) => [
      name,
      { ...currentRoute, wrappers: [nextWrapper, ...currentRoute.wrappers] },
    ]),
  );
}

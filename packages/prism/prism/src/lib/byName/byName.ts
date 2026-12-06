import { Link } from "@canonical/router-react";
import type { ReactElement } from "react";
import type { LinkByNameProps, NavigateByName, ParamsByName } from "./types.js";

/*
 * The engine names some of the site's routes only at run time: a lens's own
 * routes (`${name}:term`, `${name}:${view}`) and a class's home, read from
 * the route table. The router's types check a name against the route table
 * the site registers, which the engine cannot see. This module is the one
 * place the engine sets those types aside; everything else links through it.
 */

/** A router `Link` to a route named at run time. */
export const LinkByName = Link as unknown as (
  props: LinkByNameProps,
) => ReactElement;

/** Navigate to a route named at run time. */
export function navigateByName(
  router: { readonly navigate: unknown },
  name: string,
  params: ParamsByName,
): void {
  (router.navigate as NavigateByName).call(router, name, { params });
}

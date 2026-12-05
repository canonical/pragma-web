import type { RouteName } from "@canonical/router-core";
import type { RegisteredRouteMap } from "@canonical/router-react";
import type { AnchorHTMLAttributes } from "react";

export interface CommandPaletteProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> {
  /** The lenses the palette finds, by the name of each lens's list route. */
  readonly items: readonly RouteName<RegisteredRouteMap>[];
  /**
   * The name of the route that shows the search page. The palette's trigger
   * links to it, so the search still works without scripts, and a query
   * that matches no lens is sent to it.
   */
  readonly search: RouteName<RegisteredRouteMap>;
}

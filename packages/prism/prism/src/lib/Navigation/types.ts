import type { RouteName } from "@canonical/router-core";
import type { RegisteredRouteMap } from "@canonical/router-react";
import type { HTMLAttributes } from "react";

export interface NavigationProps
  extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /**
   * The lenses to list, in order, by the name of each lens's list route.
   * Each entry takes its label, icon and shortcut from that route's
   * `meta.lens`.
   */
  readonly items: readonly RouteName<RegisteredRouteMap>[];
}

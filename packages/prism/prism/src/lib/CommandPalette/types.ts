import type { RouteName } from "@canonical/router-core";
import type { RegisteredRouteMap } from "@canonical/router-react";

export interface CommandPaletteProps {
  /**
   * The name of the route that shows the search page. The palette's trigger
   * links to it, so the search still works without scripts, and a query
   * that matches no lens is sent to it.
   */
  readonly search: RouteName<RegisteredRouteMap>;
  /** Extra classes for the trigger link. */
  readonly className?: string;
}

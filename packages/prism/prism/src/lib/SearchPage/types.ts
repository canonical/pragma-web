import type { RouteName } from "@canonical/router-core";
import type { RegisteredRouteMap } from "@canonical/router-react";
import type { HTMLAttributes } from "react";

export interface SearchPageProps
  extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The lenses the page searches, by the name of each lens's list route. */
  readonly items: readonly RouteName<RegisteredRouteMap>[];
  /**
   * Whether the page also finds things in the graph, through its `search`
   * field, drawn as rows. Leave it off for a graph that does not serve that
   * field.
   */
  readonly graph?: boolean;
}

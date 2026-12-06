import type { ComponentProps } from "react";
import type { EntityViewEntry } from "../../../../types.js";

type EntityViewsNavOwnProps = {
  /** The lens's list route; a view's route is `name:view`. */
  readonly name: string;
  /** The views, in their order. */
  readonly views: readonly EntityViewEntry[];
  /** The thing's IRI. */
  readonly uri: string;
  /** The name of the route on show. */
  readonly current: string;
};

export type EntityViewsNavProps = EntityViewsNavOwnProps &
  Omit<ComponentProps<"nav">, keyof EntityViewsNavOwnProps>;

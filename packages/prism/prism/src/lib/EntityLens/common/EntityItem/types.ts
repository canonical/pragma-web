import type { ComponentProps, ReactNode } from "react";
import type { EntityViewEntry } from "../../types.js";

type EntityItemOwnProps = {
  /** The lens's list route, whose views are named `name:view`. */
  readonly name: string;
  /** The views, in their order. */
  readonly views: readonly EntityViewEntry[];
  /** The view on show. */
  readonly children: ReactNode;
};

export type EntityItemProps = EntityItemOwnProps &
  Omit<ComponentProps<"article">, keyof EntityItemOwnProps>;

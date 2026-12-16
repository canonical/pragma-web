import type { ComponentProps } from "react";

type EntityCardsOwnProps = {
  /** The list's name, read by assistive technology. */
  readonly label: string;
};

export type EntityCardsProps = EntityCardsOwnProps &
  Omit<ComponentProps<"ul">, keyof EntityCardsOwnProps>;

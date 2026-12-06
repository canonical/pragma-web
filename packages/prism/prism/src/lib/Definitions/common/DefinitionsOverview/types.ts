import type { ComponentProps } from "react";

type DefinitionsOverviewOwnProps = {
  /** The lens's list route, where the tree is. */
  readonly name: string;
  /** The lens's label. */
  readonly label: string;
};

export type DefinitionsOverviewProps = DefinitionsOverviewOwnProps &
  Omit<ComponentProps<"section">, keyof DefinitionsOverviewOwnProps>;

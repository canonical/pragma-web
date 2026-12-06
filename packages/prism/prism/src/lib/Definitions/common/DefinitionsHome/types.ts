import type { ComponentProps } from "react";

type DefinitionsHomeOwnProps = {
  /** The lens's list route; the overview's route is `name:overview`. */
  readonly name: string;
  /** The lens's label, the page's heading. */
  readonly label: string;
};

export type DefinitionsHomeProps = DefinitionsHomeOwnProps &
  Omit<ComponentProps<"section">, keyof DefinitionsHomeOwnProps>;

import type { ComponentProps, ReactNode } from "react";

type DefinitionsFrameOwnProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The page beside the tree. */
  readonly children: ReactNode;
};

export type DefinitionsFrameProps = DefinitionsFrameOwnProps &
  Omit<ComponentProps<"div">, keyof DefinitionsFrameOwnProps>;

import type { ComponentProps } from "react";

type TermTargetOwnProps = {
  /** The lens's list route. */
  readonly name: string;
  /** The IRI of what a property points to or where it applies. */
  readonly uri: string;
  /** The compact name of every class the graph has loaded, by IRI. */
  readonly termKeys: ReadonlyMap<string, string>;
};

export type TermTargetProps = TermTargetOwnProps &
  Omit<ComponentProps<"span">, keyof TermTargetOwnProps>;

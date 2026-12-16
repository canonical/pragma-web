import type { ComponentProps } from "react";
import type { TermProperty } from "../../../../types.js";

type PropertyInspectorOwnProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The property, as the term query answers it. */
  readonly term: TermProperty;
  /** The compact name of every class the graph has loaded, by IRI. */
  readonly termKeys: ReadonlyMap<string, string>;
};

export type PropertyInspectorProps = PropertyInspectorOwnProps &
  Omit<ComponentProps<"article">, keyof PropertyInspectorOwnProps>;

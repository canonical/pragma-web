import type { ComponentProps } from "react";
import type { TermClass } from "../../../../types.js";

type ClassInspectorOwnProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The class, as the term query answers it. */
  readonly term: TermClass;
  /** The compact name of every class the graph has loaded, by IRI. */
  readonly termKeys: ReadonlyMap<string, string>;
};

export type ClassInspectorProps = ClassInspectorOwnProps &
  Omit<ComponentProps<"article">, keyof ClassInspectorOwnProps>;

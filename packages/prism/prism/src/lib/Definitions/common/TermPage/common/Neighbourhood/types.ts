import type { ComponentProps } from "react";
import type { Ontologies, TermClass } from "../../../../types.js";

type NeighbourhoodOwnProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The class, as the term query answers it. */
  readonly term: TermClass;
  /** Every ontology the graph has loaded, whose properties connect classes. */
  readonly ontologies: Ontologies;
  /** The compact name of every class the graph has loaded, by IRI. */
  readonly termKeys: ReadonlyMap<string, string>;
};

export type NeighbourhoodProps = NeighbourhoodOwnProps &
  Omit<ComponentProps<"section">, keyof NeighbourhoodOwnProps>;

/** A class one step away, and the property that connects it, if one does. */
export type Neighbour = {
  readonly uri: string;
  readonly via?: { readonly uri: string; readonly label: string };
};

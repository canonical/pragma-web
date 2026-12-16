import type { ComponentProps } from "react";
import type { Ontologies } from "../../../../types.js";

type DefinitionsTreeOwnProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** Every ontology the graph has loaded. */
  readonly ontologies: Ontologies;
  /** The term on show, by its route param; empty on the list page. */
  readonly term: string;
};

export type DefinitionsTreeProps = DefinitionsTreeOwnProps &
  Omit<ComponentProps<"nav">, keyof DefinitionsTreeOwnProps>;

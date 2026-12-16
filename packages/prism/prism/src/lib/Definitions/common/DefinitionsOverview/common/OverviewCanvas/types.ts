import type { Ontologies } from "../../../../types.js";

export type OverviewCanvasProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** Every ontology the graph has loaded. */
  readonly ontologies: Ontologies;
};

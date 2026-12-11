import type { ComponentEntityQuery } from "#relay/__generated__/ComponentEntityQuery.graphql.js";

type Component = NonNullable<ComponentEntityQuery["response"]["component"]>;

/** A linkable neighbour: the fields every part and family link reads. */
export interface RelatedNode {
  readonly uri: string;
  readonly name: string | null | undefined;
  readonly _meta: { readonly curie: string };
}

interface Connection {
  readonly edges: ReadonlyArray<{ readonly node: RelatedNode }>;
}

export const nodesOf = (connection: Connection | undefined): RelatedNode[] =>
  connection?.edges.map((edge) => edge.node) ?? [];

/**
 * What the Anatomy section carries beyond the anatomy DSL: the component's
 * parts (graph `subcomponents`) and its family members (graph
 * `specializedBies`). The section shows when any of the three exists.
 * Parts and family members are the pair the catalog hides (spec 027 FR-013),
 * so this is where the page surfaces them.
 */
export function anatomyRelations(component: Component) {
  const parts = nodesOf(component.subcomponents);
  const specializedBy = nodesOf(component.specializedBies);
  const anatomy = component.anatomyDsl ?? component.anatomyClassic;
  return {
    anatomy,
    parts,
    specializedBy,
    shown: Boolean(anatomy) || parts.length > 0 || specializedBy.length > 0,
  };
}

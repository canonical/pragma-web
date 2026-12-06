import buildClassTree from "./buildClassTree.js";
import { COLUMN_WIDTH, ONTOLOGY_GAP, ROW_HEIGHT } from "./constants.js";
import type {
  Ontologies,
  OntologyClassEntry,
  OverviewEdge,
  OverviewNode,
} from "./types.js";

/**
 * Places every class of every ontology on a grid, as simply as it can: each
 * ontology takes columns of its own, left to right, and within it a class's
 * row is how many superclasses it has there, read from its tree by
 * superclass, so a cycle counts from where the tree breaks it. A class two
 * ontologies list is placed once. Each class has an edge to its superclass,
 * wherever that is.
 */
export default function layoutOverview(ontologies: Ontologies): {
  readonly nodes: readonly OverviewNode[];
  readonly edges: readonly OverviewEdge[];
} {
  const nodes: OverviewNode[] = [];
  const placed = new Set<string>();
  let offset = 0;

  for (const { classes } of ontologies) {
    const { roots, childrenOf } = buildClassTree(classes);
    const rows = new Map<number, number>();
    const place = (
      entries: readonly OntologyClassEntry[],
      depth: number,
    ): void => {
      for (const { uri, _meta } of entries) {
        if (!placed.has(uri)) {
          const column = rows.get(depth) ?? 0;

          rows.set(depth, column + 1);
          placed.add(uri);
          nodes.push({
            id: uri,
            label: _meta.title,
            term: _meta.curie,
            x: (offset + column) * COLUMN_WIDTH,
            y: depth * ROW_HEIGHT,
          });
        }
        place(childrenOf.get(uri) ?? [], depth + 1);
      }
    };

    place(roots, 0);
    offset += Math.max(0, ...rows.values()) + ONTOLOGY_GAP;
  }

  const edges = ontologies.flatMap(({ classes }) =>
    classes.flatMap(({ uri, superclass }) =>
      superclass && placed.has(superclass.uri)
        ? [
            {
              id: `${superclass.uri} ${uri}`,
              source: superclass.uri,
              target: uri,
            },
          ]
        : [],
    ),
  );

  return {
    nodes,
    edges: [...new Map(edges.map((edge) => [edge.id, edge])).values()],
  };
}

import { COLUMN_WIDTH, ONTOLOGY_GAP, ROW_HEIGHT } from "./constants.js";
import readDepths from "./readDepths.js";
import type { Ontologies, OverviewEdge, OverviewNode } from "./types.js";

/**
 * Places every class of every ontology on a grid, as simply as it can: each
 * ontology takes columns of its own, left to right, and within it a class's
 * row is how many superclasses it has there. Each class has an edge to its
 * superclass, wherever that is.
 */
export default function layoutOverview(ontologies: Ontologies): {
  readonly nodes: readonly OverviewNode[];
  readonly edges: readonly OverviewEdge[];
} {
  const nodes: OverviewNode[] = [];
  const placed = new Set<string>();
  let offset = 0;

  for (const { classes } of ontologies) {
    const depths = readDepths(classes);
    const rows = new Map<number, number>();

    for (const { uri, _meta } of classes) {
      if (placed.has(uri)) continue;
      const depth = depths.get(uri) ?? 0;
      const column = rows.get(depth) ?? 0;

      rows.set(depth, column + 1);
      placed.add(uri);
      nodes.push({
        id: uri,
        label: _meta.title,
        x: (offset + column) * COLUMN_WIDTH,
        y: depth * ROW_HEIGHT,
      });
    }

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

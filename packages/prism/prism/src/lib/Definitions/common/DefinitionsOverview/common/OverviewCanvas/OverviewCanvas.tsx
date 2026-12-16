import { useRouter } from "@canonical/router-react";
import { type Edge, type Node, ReactFlow } from "@xyflow/react";
import { type ReactElement, useMemo } from "react";
import { navigateByName } from "../../../../../byName/index.js";
import layoutOverview from "../../../../layoutOverview.js";
import type { OverviewCanvasProps } from "./types.js";
import "@xyflow/react/dist/style.css";

/**
 * Every class on one canvas, drawn by React Flow, each joined to its
 * superclass: a site installs React Flow beside the engine, and this module,
 * loaded only by the overview, is the only one that reads it. Choosing a
 * class opens its page. Only the classes in view are drawn, so a large graph
 * stays quick. It renders React Flow's root, whose props are React Flow's,
 * so it takes no props of an element of its own.
 */
export default function OverviewCanvas({
  name,
  ontologies,
}: OverviewCanvasProps): ReactElement {
  const router = useRouter();
  const { nodes, edges } = useMemo(() => {
    const layout = layoutOverview(ontologies);

    return {
      nodes: layout.nodes.map(
        ({ id, label, term, x, y }): Node => ({
          id,
          position: { x, y },
          data: { label, term },
        }),
      ),
      edges: layout.edges.map(
        ({ id, source, target }): Edge => ({ id, source, target }),
      ),
    };
  }, [ontologies]);

  return (
    <ReactFlow
      aria-label="Every class of the graph"
      edges={edges}
      fitView
      minZoom={0.05}
      nodes={nodes}
      nodesConnectable={false}
      nodesDraggable={false}
      onNodeClick={(_event, node) =>
        navigateByName(router, `${name}:term`, { term: String(node.data.term) })
      }
      onlyRenderVisibleElements
    />
  );
}

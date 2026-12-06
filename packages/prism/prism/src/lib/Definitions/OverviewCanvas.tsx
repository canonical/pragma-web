import { useRouter } from "@canonical/router-react";
import { type Edge, type Node, ReactFlow } from "@xyflow/react";
import { type ReactElement, useMemo } from "react";
import layoutOverview from "./layoutOverview.js";
import readTermKey from "./readTermKey.js";
import type { OverviewCanvasProps } from "./types.js";
import "@xyflow/react/dist/style.css";

/**
 * Every class on one canvas, drawn by React Flow: a site installs it beside
 * the engine, and this module, imported only by the overview, is the only
 * one that reads it. Choosing a class opens its page.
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
        ({ id, label, x, y }): Node => ({
          id,
          position: { x, y },
          data: { label },
        }),
      ),
      edges: layout.edges.map(
        ({ id, source, target }): Edge => ({ id, source, target }),
      ),
    };
  }, [ontologies]);
  const termKeys = useMemo(() => readTermKey(ontologies), [ontologies]);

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
        // The route is the site's, named at run time: the router's types
        // cannot check it.
        router.navigate(
          `${name}:term` as never,
          {
            params: { term: termKeys.get(node.id) ?? node.id },
          } as never,
        )
      }
    />
  );
}

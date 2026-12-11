import { createText } from "./createNodes.js";
import type { BuildNode } from "./types.js";

/**
 * Join nodes with a line ending between each two, as HTML renderers of
 * Markdown write blocks on lines of their own; a loose join also puts one
 * before the first and after the last.
 */
export default function joinNodes(
  nodes: readonly BuildNode[],
  loose: boolean,
): BuildNode[] {
  const joined: BuildNode[] = loose ? [createText("\n")] : [];
  nodes.forEach((node, index) => {
    if (index > 0) {
      joined.push(createText("\n"));
    }
    joined.push(node);
  });
  if (loose && nodes.length > 0) {
    joined.push(createText("\n"));
  }
  return joined;
}

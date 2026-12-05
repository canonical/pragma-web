import type { Node } from "unist";

type Point = { readonly line: number; readonly column: number };

/**
 * Find the first node of a tree that nests deeper than `maxDepth`, walking it
 * without recursion, and return where it starts, or `undefined` when none
 * does. The root is at depth 0.
 */
export default function findTooDeep(
  tree: Node,
  maxDepth: number,
): Point | undefined {
  const stack: [Node, number][] = [[tree, 0]];
  for (let entry = stack.pop(); entry !== undefined; entry = stack.pop()) {
    const [node, depth] = entry;
    if (depth > maxDepth) {
      /* v8 ignore next -- the parser gives every node a position */
      return node.position?.start ?? { line: 1, column: 1 };
    }
    const { children } = node as { children?: Node[] };
    for (const child of children ?? []) {
      stack.push([child, depth + 1]);
    }
  }
  return undefined;
}

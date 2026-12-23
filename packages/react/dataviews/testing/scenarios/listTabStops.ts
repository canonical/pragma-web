import isTabStop from "./isTabStop.js";
import listFlatChildren from "./listFlatChildren.js";

/**
 * List the elements Tab stops at, in order: a shadow root's where its host
 * stands, and a slot's where it draws what it was given. `from`, which Tab
 * leaves, is listed in its place even where Tab would not stop at it.
 */
export default function listTabStops(
  node: Node,
  from: Element | null = null,
): readonly Element[] {
  const inside = listFlatChildren(node).flatMap((child) =>
    listTabStops(child, from),
  );
  return node instanceof Element && (node === from || isTabStop(node))
    ? [node, ...inside]
    : inside;
}

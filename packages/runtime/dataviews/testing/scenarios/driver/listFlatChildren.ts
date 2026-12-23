/**
 * What stands inside a node as a page draws it: a host's shadow root in place
 * of its own children, and what a slot was given in place of its fallback.
 */
export default function listFlatChildren(node: Node): readonly Node[] {
  const assigned = node instanceof HTMLSlotElement ? node.assignedNodes() : [];
  if (assigned.length > 0) return assigned;
  const { childNodes } =
    (node instanceof Element ? node.shadowRoot : null) ?? node;
  return Array.from(childNodes);
}

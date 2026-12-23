/** What an element is drawn inside: its slot, its parent, or its root's host. */
export default function findFlatParent(node: Element): Element | null {
  const parent = node.assignedSlot ?? node.parentNode;
  if (parent instanceof ShadowRoot) {
    return parent.host;
  }
  return parent instanceof Element ? parent : null;
}

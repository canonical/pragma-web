/**
 * What an element is drawn inside: its slot, its parent, or the host of its
 * shadow root. Null at the top of the page.
 */
export default function findFlatParent(element: Element): Element | null {
  const parent = element.assignedSlot ?? element.parentElement;
  if (parent !== null) return parent;
  const root = element.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

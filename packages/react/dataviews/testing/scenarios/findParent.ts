/**
 * The element an element is drawn in: the slot it was given to, its parent,
 * or the host of the shadow root it stands in; null at the document.
 */
export default function findParent(element: Element): Element | null {
  const root = element.getRootNode();
  return (
    element.assignedSlot ??
    element.parentElement ??
    (root instanceof ShadowRoot ? root.host : null)
  );
}

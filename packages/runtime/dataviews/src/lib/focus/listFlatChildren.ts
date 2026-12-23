/**
 * The elements drawn directly inside another: a slot's own where it has any,
 * those of a host's shadow root, or its children.
 */
export default function listFlatChildren(element: Element): readonly Element[] {
  const assigned =
    element instanceof HTMLSlotElement ? element.assignedElements() : [];
  return assigned.length > 0
    ? assigned
    : [...(element.shadowRoot ?? element).children];
}

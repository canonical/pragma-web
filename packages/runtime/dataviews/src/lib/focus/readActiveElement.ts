/**
 * The element with the focus, inside however many open shadow roots; null
 * where focus is lost, on nothing a reader could act on.
 *
 * @note Impure: reads the document's focus.
 */
export default function readActiveElement({
  activeElement,
  body,
}: Document): HTMLElement | null {
  let active = activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  // What has the focus has `focus` and `blur`.
  return active === body ? null : (active as HTMLElement | null);
}

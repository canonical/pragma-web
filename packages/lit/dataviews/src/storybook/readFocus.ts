/**
 * The element that has the focus, through every shadow root: the document's
 * own active element is only the outermost host. Story-only.
 *
 * @returns The focused element, or null where nothing has the focus.
 */
export default function readFocus(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement != null) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

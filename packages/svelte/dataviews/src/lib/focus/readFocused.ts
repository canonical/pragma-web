/**
 * The element with the focus, inside however many open shadow roots.
 *
 * @param tree - The document, or the shadow root, to look from.
 * @returns The element, or null where nothing in the tree has the focus.
 * @note Impure: reads the focus of the page.
 */
export default function readFocused({
  activeElement,
}: Document | ShadowRoot): Element | null {
  return activeElement?.shadowRoot?.activeElement
    ? readFocused(activeElement.shadowRoot)
    : activeElement;
}

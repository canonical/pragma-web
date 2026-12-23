/** The element with the focus, inside whatever shadow roots hold it. */
export default function findFocusHolder(): Element | null {
  let holder = document.activeElement;
  while (holder?.shadowRoot?.activeElement) {
    holder = holder.shadowRoot.activeElement;
  }
  return holder;
}

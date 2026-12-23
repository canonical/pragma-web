/**
 * Give a control its focus back where a reordered list moved it: an element
 * moved in the document loses the focus, and Svelte moves the listed ones.
 *
 * @param getOrder - The list, so its order is what this follows.
 */
export default function useSteadyFocus(getOrder: () => unknown): void {
  let held: Element | null = null;
  // Reads who has the focus before each new order is drawn.
  $effect.pre(() => {
    getOrder();
    held = document.activeElement;
  });
  // Gives it back once the order is drawn, where the move alone took it.
  $effect(() => {
    getOrder();
    if (
      document.activeElement === document.body &&
      held instanceof HTMLElement &&
      held.isConnected
    ) {
      held.focus();
    }
    held = null;
  });
}

/** Whether the browser places a popover through CSS anchor positioning. */
export const supportsAnchors = (): boolean =>
  globalThis.CSS?.supports?.("anchor-name: --a") ?? false;

/**
 * Place a popover under the focused entry, for browsers without CSS anchor
 * positioning, where the stylesheet cannot: above it when there is no room
 * below, and inside the viewport's inline edges.
 *
 * @param popover - The popover, in the same tree as the entry.
 * @note Impure: reads the focused element's box and writes the popover's
 * position.
 */
export default function placeUnderFocus(popover: HTMLElement): void {
  if (supportsAnchors()) return;
  const anchor = (popover.getRootNode() as Document | ShadowRoot).activeElement;
  if (!(anchor instanceof HTMLElement)) return;
  const box = anchor.getBoundingClientRect();
  const height = popover.offsetHeight;
  const isRoomBelow = box.bottom + height <= window.innerHeight;
  const top = isRoomBelow || box.top < height ? box.bottom : box.top - height;
  const left = Math.max(
    0,
    Math.min(box.left, window.innerWidth - popover.offsetWidth),
  );
  // Physical, as the box is: in right-to-left text the inline start is the
  // right edge.
  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;
}

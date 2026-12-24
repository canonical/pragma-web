/**
 * Call `onResize` with each resize of one element.
 *
 * @param element - The element to follow.
 * @param onResize - Told of each report, the first of which follows at once.
 * @returns What stops it, or nothing where the page has no resize observer.
 */
export default function observeResize(
  element: Element,
  onResize: (entry: ResizeObserverEntry) => void,
): (() => void) | undefined {
  if (typeof ResizeObserver === "undefined") return undefined;
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) onResize(entry);
  });
  observer.observe(element);
  return () => observer.disconnect();
}

import { HEIGHT_MESSAGE, MEASURE_MESSAGE } from "./constants.js";

/**
 * Tells the page that embeds this one how tall its content is: now, whenever that changes, and whenever the
 * embedding page asks. The embedding page can then give its iframe the right height. The other side is
 * `fitEmbeds`, which asks when it starts, so it does not matter which of the two pages is ready first.
 *
 * @param element - The element whose height is the content's; the document's root, usually.
 * @param target - The window to tell; the parent, usually.
 * @returns A function that stops telling.
 * @note Impure: it observes the element, listens to the window, and posts messages to another window.
 */
export default function announceHeight(
  element: HTMLElement,
  target: Window = window.parent,
): () => void {
  const tell = (): void => {
    target.postMessage(
      { type: HEIGHT_MESSAGE, height: element.scrollHeight },
      "*",
    );
  };
  const answer = (event: MessageEvent): void => {
    const data = event.data as { type?: unknown } | null;
    if (data?.type === MEASURE_MESSAGE) tell();
  };
  const observer = new ResizeObserver(tell);
  observer.observe(element);
  addEventListener("message", answer);
  tell();
  return () => {
    observer.disconnect();
    removeEventListener("message", answer);
  };
}

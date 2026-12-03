import { HEIGHT_MESSAGE, MEASURE_MESSAGE } from "./constants.js";

/**
 * Gives each iframe the height its page announces, so an embedded clip takes exactly the room it needs and
 * never scrolls inside its frame. The other side is `announceHeight`, or `mountScenes` with `embedded`.
 *
 * It asks every iframe for its height when it starts and each time an iframe loads, so it does not matter which
 * of the two pages is ready first.
 *
 * @param root - Where the iframes are.
 * @returns A function that stops listening.
 * @note Impure: it listens to the window and to iframes, posts messages to them, and sets their height.
 */
export default function fitEmbeds(root: ParentNode = document): () => void {
  const frames = Array.from(root.querySelectorAll("iframe"));
  const listen = (event: MessageEvent): void => {
    const data = event.data as { type?: unknown; height?: unknown } | null;
    if (data?.type !== HEIGHT_MESSAGE || typeof data.height !== "number") {
      return;
    }
    for (const frame of frames) {
      if (frame.contentWindow === event.source) {
        frame.style.height = `${data.height}px`;
      }
    }
  };
  const ask = (frame: HTMLIFrameElement): void => {
    frame.contentWindow?.postMessage({ type: MEASURE_MESSAGE }, "*");
  };
  const asks = frames.map((frame) => {
    const onLoad = (): void => ask(frame);
    frame.addEventListener("load", onLoad);
    ask(frame);
    return (): void => frame.removeEventListener("load", onLoad);
  });
  addEventListener("message", listen);
  return () => {
    removeEventListener("message", listen);
    for (const stop of asks) stop();
  };
}

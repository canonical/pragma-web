import { waitFor } from "storybook/test";
import queryDeep from "./queryDeep.js";

/** The frame's page once it stands whole; undefined until then. */
const readPage = (frame: HTMLIFrameElement | null): HTMLElement | undefined => {
  const page = frame?.contentDocument;
  // A frame starts with an empty document, which is whole too.
  return page?.readyState === "complete" && page.body.firstElementChild !== null
    ? page.body
    : undefined;
};

/**
 * The queries of the page a story's frame shows, once the browser has loaded
 * all of it: a frame's document is there before its markup is parsed, and a
 * query asked then finds half a page. Story-only.
 *
 * @param canvasElement - The story's canvas, which holds the frame.
 * @returns The queries, which reach into each shadow root of the page.
 * @throws When the frame's page does not load in time.
 */
export default async function findFramedPage(
  canvasElement: HTMLElement,
): Promise<ReturnType<typeof queryDeep>> {
  return queryDeep(
    await waitFor(() => {
      const page = readPage(canvasElement.querySelector("iframe"));
      if (page === undefined) {
        throw new Error("the frame's page has not loaded");
      }
      return page;
    }),
  );
}

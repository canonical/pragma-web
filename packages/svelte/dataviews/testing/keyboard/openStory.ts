import type { Page } from "playwright/test";

/** The phases a story's render stops in, settled or failed. */
const STOPPED_PHASES: readonly string[] = [
  "completed",
  "finished",
  "aborted",
  "errored",
  "playErrored",
];

/**
 * Open a story of the built Storybook alone, and wait for its play to finish.
 *
 * @param page - The page to open it in.
 * @param id - The story's id.
 * @throws When the story's render or its play fails.
 * @note Impure: navigates the page.
 */
export default async function openStory(page: Page, id: string): Promise<void> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  const stopped = await page.waitForFunction((phases) => {
    const phase = (
      window as {
        readonly __STORYBOOK_PREVIEW__?: {
          readonly currentRender?: { readonly phase?: string };
        };
      }
    ).__STORYBOOK_PREVIEW__?.currentRender?.phase;
    return phase !== undefined && phases.includes(phase) ? phase : null;
  }, STOPPED_PHASES);
  const phase = await stopped.jsonValue();
  if (phase !== "completed" && phase !== "finished") {
    throw new Error(`the story ${id} stopped: ${phase}`);
  }
}

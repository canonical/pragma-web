/** Opens one story of the built Storybook for the checks beside this file. */

import type { Page } from "playwright/test";

/** The render phases after which a story is drawn and its play done. */
const SETTLED_PHASES: readonly string[] = ["completed", "finished"];

/** The render phases a story stops in without having drawn or played. */
const FAILED_PHASES: readonly string[] = ["errored", "aborted"];

/**
 * Open one story alone, and wait until its play is done.
 *
 * @throws When the story, or its play, fails.
 * @note Impure: navigates the page.
 */
export default async function openStory(
  page: Page,
  story: string,
): Promise<void> {
  await page.goto(`/iframe.html?id=${story}&viewMode=story`);
  const stopped = await page.waitForFunction(
    (phases) => {
      const phase = (
        window as {
          readonly __STORYBOOK_PREVIEW__?: {
            readonly currentRender?: { readonly phase?: string };
          };
        }
      ).__STORYBOOK_PREVIEW__?.currentRender?.phase;
      return phase !== undefined && phases.includes(phase) ? phase : null;
    },
    [...SETTLED_PHASES, ...FAILED_PHASES],
  );
  const phase = await stopped.jsonValue();
  if (phase === null || FAILED_PHASES.includes(phase)) {
    throw new Error(`${story} stopped before its play was done: ${phase}`);
  }
}

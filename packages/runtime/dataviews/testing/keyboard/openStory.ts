/** Opens one story of the built Storybook for the Chromium journeys. */

import { expect, type Page } from "playwright/test";

/** The render phases after which a story is drawn and its play function done. */
const SETTLED_PHASES: readonly string[] = ["completed", "finished"];

/** The render phases a story stops in without rendering. */
const FAILED_PHASES: readonly string[] = ["errored", "aborted"];

/**
 * Open one story alone, and wait until Storybook reports it rendered and its
 * play function finished: a walk that began while a play function was still
 * moving focus would count the wrong controls.
 *
 * @note Impure: navigates the page.
 */
export default async function openStory(page: Page, id: string): Promise<void> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  const stopped = await page.waitForFunction(
    (phases) => {
      const preview = (
        window as {
          readonly __STORYBOOK_PREVIEW__?: {
            readonly currentRender?: { readonly phase?: string };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      const phase = preview?.currentRender?.phase;
      return phase !== undefined && phases.includes(phase) ? phase : null;
    },
    [...SETTLED_PHASES, ...FAILED_PHASES],
  );
  const phase = await stopped.jsonValue();
  await stopped.dispose();
  if (phase === null || FAILED_PHASES.includes(phase)) {
    throw new Error(`story ${id} stopped without rendering: ${phase}`);
  }
  await expect(page.locator("#storybook-root > *").first()).toBeAttached();
}

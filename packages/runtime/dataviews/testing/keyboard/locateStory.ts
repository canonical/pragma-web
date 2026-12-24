import type { Locator, Page } from "playwright/test";

/**
 * Locate what holds an open story's markup: the story's root, or, where the
 * story draws a server's page in a frame that runs none of the page's
 * scripts, that frame's page. A locator looks through shadow roots by
 * itself, and through no frame.
 *
 * @param page - The page, with one story open alone.
 * @returns The locator a walk finds the story's elements under.
 */
export default function locateStory(page: Page): Locator {
  const [framed] = page.mainFrame().childFrames();
  return framed === undefined
    ? page.locator("#storybook-root")
    : framed.locator("body");
}

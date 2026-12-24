/**
 * The pagination bar in a small window, as page zoom makes one, over the
 * built Storybook: the page is no wider than the window, and the bar hides
 * no control that a keyboard reaches.
 */

import { expect, test } from "playwright/test";
import openStory from "./openStory.js";

type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** Whether the outer box hides the whole of the inner one. */
const covers = (outer: Box, inner: Box): boolean =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

test.describe("PaginationBar in a small window", () => {
  test("at 400 % zoom, the bar makes the page no wider than the window", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await openStory(page, "subcomponents-paginationbar--middle-page");
    await expect(
      page.getByRole("navigation", { name: "Pagination" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  });

  for (const { zoom, width, height } of [
    { zoom: "400 % zoom of 1280 by 1024", width: 320, height: 256 },
    { zoom: "200 % zoom of 1280 by 720", width: 640, height: 360 },
  ]) {
    test(`at ${zoom}, Tab reaches the bar and no focused control before it lies wholly behind it`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openStory(
        page,
        "documentation-guides-composition--connected-parts",
      );
      const bar = page.getByRole("navigation", { name: "Pagination" });
      const hidden: number[] = [];
      let stop = 0;
      for (; stop < 200; stop += 1) {
        await page.keyboard.press("Tab");
        if ((await bar.locator(":focus").count()) > 0) break;
        const control = await page.locator(":focus").last().boundingBox();
        const over = await bar.boundingBox();
        if (control === null || over === null) {
          throw new Error("expected a focused control and the bar on the page");
        }
        if (covers(over, control)) hidden.push(stop);
      }
      await expect(bar.locator(":focus")).toHaveCount(1);
      expect(stop).toBeGreaterThan(0);
      expect(hidden).toEqual([]);
    });
  }
});

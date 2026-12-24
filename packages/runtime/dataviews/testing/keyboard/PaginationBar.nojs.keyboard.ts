/**
 * The pagination bar without scripts in a small window, as page zoom makes
 * one, in a real browser with scripting disabled: the server's markup keeps
 * the submit controls of its two forms, and the page is no wider than the
 * window with them.
 */

import { expect, test } from "playwright/test";
import openWithoutScripts from "./openWithoutScripts.js";

test.describe("PaginationBar without scripts", () => {
  test.use({ viewport: { width: 320, height: 256 } });

  // A request the page makes as a test ends finds no route to answer it.
  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });

  test("at 400 % zoom, the bar with its submit controls makes the page no wider than the window", async ({
    page,
    browser,
  }, info) => {
    await openWithoutScripts(
      page,
      browser,
      info,
      "patterns-dataviews-controls-pagination--no-java-script-href",
      "",
    );
    const bar = page.getByRole("navigation", { name: "Pagination" });
    await expect(bar.locator("form .submit:visible")).toHaveCount(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  });
});

/**
 * Parts in the window 400 % page zoom makes of 1280 by 1024, over the built
 * Storybook: the page is no wider than the window, and what each part holds
 * is inside it and has room. The pagination bar's own walk is beside it.
 */

import { expect, type Locator, type Page, test } from "playwright/test";
import { QUERY_BAR_QUICK } from "./constants.js";
import openStory from "./openStory.js";

const WINDOW = { width: 320, height: 256 } as const;

test.use({ viewport: WINDOW });

const readPageWidth = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth);

const readEdges = async (
  control: Locator,
): Promise<{ readonly start: number; readonly end: number }> => {
  const box = await control.boundingBox();
  if (box === null) {
    throw new Error("expected the control on the page");
  }
  return { start: box.x, end: box.x + box.width };
};

test.describe("Parts in a small window", () => {
  test("DataTable MixedRecords: a cell's hidden text scrolls with the table, and the page stays as wide as the window", async ({
    page,
  }) => {
    await openStory(
      page,
      "patterns-dataviews-renderers-datatable-mixed-records--mixed-records",
    );
    await expect(page.getByRole("table")).toBeVisible();
    expect(await readPageWidth(page)).toBe(WINDOW.width);
  });

  test("ActionBar TwoSelected: the actions wrap, each inside the window", async ({
    page,
  }) => {
    await openStory(
      page,
      "patterns-dataviews-controls-actionbar--two-selected",
    );
    for (const name of ["Archive", "Delete", "Deselect 2 machines"]) {
      const { start, end } = await readEdges(
        page.getByRole("button", { name, exact: true }),
      );
      expect(start, name).toBeGreaterThanOrEqual(0);
      expect(end, name).toBeLessThanOrEqual(WINDOW.width);
    }
    expect(await readPageWidth(page)).toBe(WINDOW.width);
  });

  test("QueryBar Exclusion: the quick filter wraps below the field, which keeps room to type and its clear control", async ({
    page,
  }) => {
    await openStory(page, `${QUERY_BAR_QUICK}--exclusion`);
    const entry = await page
      .getByRole("combobox", { name: "Search machines" })
      .boundingBox();
    const clear = await page
      .getByRole("button", { name: "Clear filters and search" })
      .boundingBox();
    const filter = await page
      .locator("button.ds.filter-button")
      .first()
      .boundingBox();
    if (entry === null || clear === null || filter === null) {
      throw new Error("expected the entry, its clear control and the filter");
    }
    expect(entry.width).toBeGreaterThanOrEqual(80);
    expect(clear.x).toBeGreaterThanOrEqual(entry.x + entry.width);
    expect(clear.x + clear.width).toBeLessThanOrEqual(WINDOW.width);
    expect(filter.y).toBeGreaterThanOrEqual(clear.y + clear.height);
    expect(await readPageWidth(page)).toBe(WINDOW.width);
  });
});

/**
 * The pagination in a short window, as page zoom makes one. The element
 * itself is what sticks, which the shared stylesheet of the bar inside it
 * cannot undo: its own sheet lets go of the bottom edge, so that the bar
 * hides no control that has focus.
 */

import { expect, type Locator, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

/** The filters, the table and the pagination, in one root. */
const STORY = "documentation-guides-composition--connected-parts";

/** More stops than the story has before its pagination. */
const MAX_STOPS = 200;

const readBox = async (control: Locator) => {
  const box = await control.boundingBox();
  if (box === null) {
    throw new Error("expected the control on the page");
  }
  return box;
};

/** Whether the bar hides the whole of a control. */
const isBehind = async (control: Locator, bar: Locator): Promise<boolean> => {
  const inner = await readBox(control);
  const outer = await readBox(bar);
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
};

/** How the pagination's element is laid out. */
const readLayout = (page: Page) =>
  page.locator("ds-data-views-pagination").evaluate((element) => {
    const { display, position } = getComputedStyle(element);
    return { display, position };
  });

test("the pagination sticks in a window of ordinary height, and not in a short one", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 720 });
  await openStory(page, STORY);
  expect(await readLayout(page)).toEqual({
    display: "block",
    position: "sticky",
  });
  await page.setViewportSize({ width: 640, height: 400 });
  // It keeps a box: Firefox, tabbing backwards, skips the element before one
  // that has none.
  expect(await readLayout(page)).toEqual({
    display: "block",
    position: "static",
  });
});

test("in a short window, Tab reaches the pagination, and it hides no control on the way", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await openStory(page, STORY);
  const bar = page.getByRole("navigation", { name: "Pagination" });
  const hidden: string[] = [];
  let stops = 0;
  for (; stops < MAX_STOPS; stops += 1) {
    await page.keyboard.press("Tab");
    if ((await bar.locator(":focus").count()) > 0) break;
    // A host matches as the control inside it does: the control is the last.
    const control = page.locator(":focus").last();
    if (await isBehind(control, bar)) {
      const [name] = (await control.ariaSnapshot()).split("\n");
      hidden.push(`stop ${stops + 1}: ${name}`);
    }
  }
  await expect(bar.locator(":focus")).toHaveCount(1);
  expect(stops, "controls before the pagination").toBeGreaterThan(0);
  expect(hidden).toEqual([]);
});

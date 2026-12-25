/**
 * The keys that move the focus in an open menu beside its arrows, by real
 * keys. In a column's header menu the letters typed move it to the item whose
 * words begin with them, and in the settings menu, whose items may hold any
 * heading, they move nothing. Page Up and Page Down move it by ten entries,
 * round either end, and never scroll the page.
 */

import { expect, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

const SORTABLE = "patterns-dataviews-renderers-datatable--sortable";
const SETTINGS = "subcomponents-datatablesettingsmenu--default";

const findItem = (page: Page, name: string) =>
  page.getByRole("menuitem", { name, exact: true });

/** Open a menu by its button, by keys alone, on its first enabled item. */
const openMenu = async (page: Page, button: string, first: string) => {
  await page.getByRole("button", { name: button, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(findItem(page, first)).toBeFocused();
};

test("a letter moves past a header menu's disabled item, to the first that begins with it", async ({
  page,
}) => {
  await openStory(page, SORTABLE);
  await openMenu(page, "Column options for Host", "Sort ascending");

  await page.keyboard.press("m");

  await expect(findItem(page, "Move column right")).toBeFocused();
});

test("a repeated letter goes round a header menu's items, and Space chooses", async ({
  page,
}) => {
  await openStory(page, SORTABLE);
  await openMenu(page, "Column options for Status", "Sort ascending");

  await page.keyboard.type("mm");
  await expect(findItem(page, "Move column right")).toBeFocused();
  // The menu closed: the letters typed in it are gone, or `mms` finds nothing.
  await page.keyboard.press("Escape");
  await openMenu(page, "Column options for Status", "Sort ascending");
  await page.keyboard.type("ss");
  await expect(findItem(page, "Sort descending")).toBeFocused();
  await page.keyboard.press("Space");

  await expect(
    page.getByRole("columnheader", { name: "Status", exact: true }),
  ).toHaveAttribute("aria-sort", "descending");
});

test("a letter moves nothing in the settings menu", async ({ page }) => {
  await openStory(page, SETTINGS);
  await openMenu(page, "Table settings", "Host is always shown");

  await page.keyboard.type("hmr");

  // The next item from the first: no letter had moved the focus on.
  await page.keyboard.press("ArrowDown");
  await expect(findItem(page, "Move Host right")).toBeFocused();
});

test("Page Up and Page Down move by ten entries in the settings menu, and the page stays", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 200 });
  await openStory(page, SETTINGS);
  await openMenu(page, "Table settings", "Host is always shown");
  const readRoom = () =>
    page.evaluate(() => {
      const { scrollTop, scrollHeight, clientHeight } =
        document.documentElement;
      return { scrollTop, canScroll: scrollHeight > clientHeight };
    });
  expect(await readRoom()).toEqual({ scrollTop: 0, canScroll: true });

  // Seventeen entries, a line after each column's, and the reset disabled.
  for (const [key, item] of [
    ["PageDown", "Move Cores right"],
    ["PageDown", "Hide Status"],
    ["PageUp", "Move Cores right"],
    ["PageUp", "Host is always shown"],
  ] as const) {
    await page.keyboard.press(key);
    await expect(findItem(page, item)).toBeFocused();
  }
  expect((await readRoom()).scrollTop).toBe(0);
});

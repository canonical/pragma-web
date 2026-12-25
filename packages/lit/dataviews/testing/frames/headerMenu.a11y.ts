/**
 * The letters typed in an open menu, by real keys: in a column's header menu
 * they move the focus to the item whose words begin with them, and in the
 * settings menu, whose items may hold any heading, they move nothing.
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

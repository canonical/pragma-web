/**
 * Typing a letter in a column's header menu, in the built Storybook: focus
 * goes to the item whose words begin with what is typed, as in React's.
 */

import { expect, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

/** How long the letters typed are kept, in milliseconds. */
const KEPT_MS = 700;

/** Open the menu of a button with the keyboard, on its first enabled item. */
const openMenu = async (page: Page, button: string): Promise<void> => {
  await page.getByRole("button", { name: button, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[role="menuitem"]:focus')).toHaveCount(1);
};

test("Sortable: letters move in a header's menu, past a disabled item", async ({
  page,
}) => {
  await page.clock.install();
  await openStory(page, "patterns-dataviews-renderers-datatable--sortable");
  const item = (name: string) => page.getByRole("menuitem", { name });
  await openMenu(page, "Column options for Host");
  // The first column cannot move left.
  await page.keyboard.press("m");
  await expect(item("Move column right")).toBeFocused();
  // The focus returns a moment after the menu closes.
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Column options for Host", exact: true }),
  ).toBeFocused();

  await openMenu(page, "Column options for Status");
  await page.keyboard.type("mo");
  await expect(item("Move column left")).toBeFocused();
  // The letters typed before are forgotten.
  await page.clock.fastForward(KEPT_MS);
  await page.keyboard.type("s");
  await expect(item("Sort ascending")).toBeFocused();
  await page.keyboard.type("s");
  await expect(item("Sort descending")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("columnheader", { name: "Status", exact: true }),
  ).toHaveAttribute("aria-sort", "descending");
});

test("Default: a letter moves nothing in the settings menu", async ({
  page,
}) => {
  await page.clock.install();
  await openStory(page, "subcomponents-datatablesettingsmenu--default");
  await openMenu(page, "Table settings");
  const readFocused = () =>
    page.evaluate(() => document.activeElement?.textContent);
  const first = await readFocused();
  for (const letter of ["m", "s", "r", "h", "h"]) {
    await page.keyboard.press(letter);
    expect(await readFocused()).toBe(first);
    // Each letter is looked for alone.
    await page.clock.fastForward(KEPT_MS);
  }
});

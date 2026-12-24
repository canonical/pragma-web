/**
 * The application's one route with scripting disabled: the server draws the
 * rows, and a link or a GET form asks it for another page.
 */

import { expect, test } from "playwright/test";
import readRows from "./readRows.js";

test("a link leads to the next page, which the server draws", async ({
  page,
}) => {
  await page.goto("/");
  expect((await readRows(page)).at(0)).toBe("host-001");

  await page.getByRole("link", { name: "Next page" }).click();

  await expect(page).toHaveURL(/page=2/);
  expect((await readRows(page)).at(0)).toBe("host-051");
});

test("the search's GET form asks the server for the rows that match", async ({
  page,
}) => {
  await page.goto("/?sort=name__desc");

  await page.getByRole("searchbox").fill("host-00");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/q=host-00/);
  await expect(page).toHaveURL(/sort=name__desc/);
  expect(await readRows(page)).toHaveLength(9);
  expect((await readRows(page)).at(0)).toBe("host-009");
});

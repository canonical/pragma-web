/**
 * The application's one route with scripts: SvelteKit moves the address, its
 * `load` answers each page, and the table shows what it answered.
 */

import { expect, type Page, test } from "playwright/test";
import readRows from "./readRows.js";

/** What the page threw, by test: none may. */
const thrown: Error[] = [];
test.beforeEach(({ page }) => {
  thrown.length = 0;
  page.on("pageerror", (error) => thrown.push(error));
});
test.afterEach(() => {
  expect(thrown).toEqual([]);
});

/** Open the route, and wait until scripts have taken over its parts. */
const open = async (page: Page, address: string): Promise<void> => {
  await page.goto(address);
  await expect(page.locator("nav[data-hydrated]")).toBeVisible();
};

/** The first row the table shows. */
const readFirst = async (page: Page): Promise<string | undefined> =>
  (await readRows(page)).at(0);

test("the server's page holds the rows for the request's address", async ({
  request,
}) => {
  const markup = await (await request.get("/?page=2&sort=name__desc")).text();

  expect(markup).toContain(">host-070<");
  expect(markup).not.toContain(">host-120<");
  expect(markup.split("<tr ").length - 1).toBe(51);
});

test("a sort and a next page move the address and the rows, and Back and Forward restore them", async ({
  page,
}) => {
  await open(page, "/");
  expect(await readFirst(page)).toBe("host-001");

  // Ascending first, then descending.
  const sort = page.getByRole("button", { name: "Host", exact: true });
  await sort.click();
  await sort.click();
  await expect(page).toHaveURL(/sort=name__desc/);
  await expect.poll(() => readFirst(page)).toBe("host-120");

  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect.poll(() => readFirst(page)).toBe("host-070");
  await expect(page.locator("nav .summary")).toContainText("51");

  await page.goBack();
  await expect(page).not.toHaveURL(/page=2/);
  await expect.poll(() => readFirst(page)).toBe("host-120");

  await page.goForward();
  await expect(page).toHaveURL(/page=2/);
  await expect.poll(() => readFirst(page)).toBe("host-070");
});

test("a refresh runs load again and keeps the address", async ({ page }) => {
  await open(page, "/?page=3");
  const loads = page.locator("output");
  const before = Number(await loads.textContent());

  await page.getByRole("button", { name: "Refresh" }).click();

  await expect
    .poll(async () => Number(await loads.textContent()))
    .toBe(before + 1);
  await expect(page).toHaveURL(/page=3/);
  expect(await readFirst(page)).toBe("host-101");
});

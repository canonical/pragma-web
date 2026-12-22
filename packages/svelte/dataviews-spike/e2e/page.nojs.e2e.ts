import { expect, test } from "playwright/test";

const firstName = "tbody tr:first-child td:nth-child(2)";

test("a header link sorts, from the first page, keeping the filter", async ({
  page,
}) => {
  await page.goto("/?kind=pattern&page=2&size=10");
  await page.getByRole("link", { name: "Name" }).click();
  await expect(page).toHaveURL("/?kind=pattern&sort=name__asc&page=1&size=10");
  await expect(
    page.getByRole("columnheader", { name: "Name" }),
  ).toHaveAttribute("aria-sort", "ascending");
  await expect(page.locator(firstName)).toHaveText("ActionBar");
});

test("the GET form filters, keeping the sort and dropping the page", async ({
  page,
}) => {
  await page.goto("/?sort=name__desc&page=3&size=10&theme=dark");
  await page.getByRole("checkbox", { name: "layout", exact: true }).check();
  await page.getByRole("checkbox", { name: "group", exact: true }).check();
  await page.getByRole("button", { name: "Apply filters" }).click();
  const { searchParams } = new URL(page.url());
  expect(searchParams.getAll("kind")).toEqual(["layout", "group"]);
  expect(searchParams.get("sort")).toBe("name__desc");
  expect(searchParams.get("theme")).toBe("dark");
  expect(searchParams.get("page")).toBeNull();
  await expect(page.locator(".summary")).toHaveText(/of 30/);
});

test("the page links and the two window forms page", async ({ page }) => {
  await page.goto("/?kind=pattern&size=10");
  await page.getByRole("link", { name: "next page" }).click();
  await expect(page).toHaveURL(/page=2&size=10/);
  await page
    .getByRole("combobox", { name: "Rows per page" })
    .selectOption("25");
  await page.locator(".page-size .submit").click();
  await expect(page).toHaveURL("/?size=25&kind=pattern");
  await expect(page.locator("tbody tr")).toHaveCount(25);
  await page
    .getByRole("combobox", { name: "Page", exact: true })
    .selectOption("3");
  await page.locator(".page .submit").click();
  await expect(page.locator("tbody tr")).toHaveCount(14);
});

test("the form package's ChoicesField submits the same query", async ({
  page,
}) => {
  await page.goto("/field?sort=name__asc");
  await page.getByRole("checkbox", { name: /^layout/ }).check();
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/kind=layout/);
  await expect(page.getByRole("checkbox", { name: /^layout/ })).toBeChecked();
  await expect(page.locator("tbody tr")).toHaveCount(20);
});

test("nothing that needs scripts is offered", async ({ page }) => {
  await page.goto("/");
  for (const box of await page.locator("table input").all()) {
    await expect(box).toBeDisabled();
  }
  await expect(page.locator("tr[aria-selected]")).toHaveCount(0);
});

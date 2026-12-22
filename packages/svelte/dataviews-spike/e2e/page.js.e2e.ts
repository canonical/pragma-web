import { expect, type Page, test } from "playwright/test";

const hydrated = (page: Page) =>
  page.waitForSelector("nav[data-hydrated]", { state: "attached" });

/** What the page said on its console, and every API request it made. */
const listen = (page: Page) => {
  const said: string[] = [];
  const asked: string[] = [];
  page.on("console", (message) => said.push(message.text()));
  page.on("pageerror", (error) => said.push(String(error)));
  page.on("request", (request) => {
    if (request.url().includes("/api/"))
      asked.push(new URL(request.url()).search);
  });
  return { said, asked };
};

/** Hold the client script back until the returned release is called. */
const holdScript = async (page: Page) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/client.js", async (route) => {
    await held;
    await route.continue();
  });
  return release;
};

test("hydration keeps the server's rows, warns of nothing and asks nothing", async ({
  page,
}) => {
  const { said, asked } = listen(page);
  const release = await holdScript(page);
  await page.goto("/?kind=pattern&sort=name__desc&page=2&size=10", {
    waitUntil: "commit",
  });
  await page.waitForSelector("tbody tr");
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll("tbody tr")];
    const replaced: string[] = [];
    new MutationObserver((records) => {
      for (const { removedNodes } of records) {
        for (const node of removedNodes) {
          if (node instanceof Element) {
            replaced.push(`${node.tagName}.${node.className}`);
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
    Object.assign(window, { rows, replaced });
  });
  release();
  await hydrated(page);
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(() => {
      const { rows } = window as unknown as { rows: Element[] };
      const now = [...document.querySelectorAll("tbody tr")];
      return rows.length === 10 && rows.every((row, at) => row === now[at]);
    }),
  ).toBe(true);
  // Only the four sort links, each replaced by its button once scripts run.
  expect(
    await page.evaluate(
      () => (window as unknown as { replaced: string[] }).replaced,
    ),
  ).toEqual(["A.sort", "A.sort", "A.sort", "A.sort"]);
  expect(asked).toEqual([]);
  expect(said).toEqual([]);
});

test("a sort, a filter and a page are one request each, and Back returns", async ({
  page,
}) => {
  const { said, asked } = listen(page);
  await page.goto("/?size=10");
  await hydrated(page);
  await page.getByRole("button", { name: "Name" }).click();
  await expect(page).toHaveURL("/?sort=name__asc&page=1&size=10");
  await page.getByRole("checkbox", { name: "layout", exact: true }).check();
  await expect(page).toHaveURL("/?kind=layout&sort=name__asc&page=1&size=10");
  await expect(page.locator(".summary")).toHaveText(/of 20/);
  await page.getByRole("link", { name: "next page" }).click();
  await expect(page).toHaveURL(/page=2/);
  expect(asked).toHaveLength(3);
  await page.goBack();
  await page.goBack();
  await expect(
    page.getByRole("checkbox", { name: "layout", exact: true }),
  ).not.toBeChecked();
  await expect(page).toHaveURL("/?sort=name__asc&page=1&size=10");
  await expect(page.locator(".summary")).toHaveText(/of 366/);
  expect(asked).toHaveLength(3);
  expect(said).toEqual([]);
});

test("a header link focused before hydration hands the focus to its button", async ({
  page,
}) => {
  const release = await holdScript(page);
  await page.goto("/", { waitUntil: "commit" });
  await page.getByRole("link", { name: "Kind" }).focus();
  release();
  await hydrated(page);
  await expect(page.getByRole("button", { name: "Kind" })).toBeFocused();
});

test("a box ticked before hydration keeps the focus and is applied", async ({
  page,
}) => {
  const { said } = listen(page);
  const release = await holdScript(page);
  await page.goto("/?size=10", { waitUntil: "commit" });
  const box = page.getByRole("checkbox", { name: "layout", exact: true });
  await page.getByRole("checkbox", { name: "group", exact: true }).check();
  await box.check();
  await box.focus();
  release();
  await hydrated(page);
  await expect(box).toBeFocused();
  await expect(box).toBeChecked();
  await expect(page).toHaveURL(/kind=group&kind=layout/);
  await expect(page.locator(".summary")).toHaveText(/of 30/);
  expect(said).toEqual([]);
});

test("selecting one row touches that row, the select-all box and the count", async ({
  page,
}) => {
  await page.goto("/?size=50");
  await hydrated(page);
  await page.evaluate(() => {
    const touched = new Set<string>();
    Object.assign(window, { touched });
    new MutationObserver((records) => {
      for (const { target } of records) {
        const element =
          target instanceof Element
            ? target
            : (target.parentElement as Element);
        const row = element.closest("tbody tr");
        touched.add(
          row === null
            ? element.tagName
            : `row ${[...(row.parentElement as Element).children].indexOf(row)}`,
        );
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  });
  await page.locator("tbody input").nth(3).check();
  await expect(page.locator("output")).toHaveText("1 selected");
  expect(
    await page.evaluate(() => [
      ...(window as unknown as { touched: Set<string> }).touched,
    ]),
  ).toEqual(["row 3", "OUTPUT"]);
  expect(
    await page
      .getByRole("checkbox", { name: /select all/i })
      .evaluate((box: HTMLInputElement) => box.indeterminate),
  ).toBe(true);
});

test("the form package's ChoicesField applies through the handle", async ({
  page,
}) => {
  const { said } = listen(page);
  await page.goto("/field?size=10");
  await hydrated(page);
  await page.getByRole("checkbox", { name: /^layout/ }).check();
  await expect(page).toHaveURL(/kind=layout/);
  await page.goBack();
  await expect(
    page.getByRole("checkbox", { name: /^layout/ }),
  ).not.toBeChecked();
  expect(said).toEqual([]);
});

test("requests rendered at once share no state", async ({ request }) => {
  const kinds = ["component", "subcomponent", "pattern", "layout", "group"];
  const pages = await Promise.all(
    Array.from({ length: 50 }, async (_, at) => {
      const kind = kinds.at(at % 5) as string;
      const response = await request.get(`/?kind=${kind}&size=10`);
      return { kind, text: await response.text() };
    }),
  );
  for (const { kind, text } of pages) {
    const shown = new Set(
      [...text.matchAll(/class="kind-(\w+)"/g)].map(([, name]) => name),
    );
    expect([...shown]).toEqual([kind]);
  }
});

test("a source with no readDelivery loses the server's rows at hydration", async ({
  page,
}) => {
  const { said, asked } = listen(page);
  await page.addInitScript(() => Object.assign(window, { coldSource: true }));
  const release = await holdScript(page);
  await page.goto("/?size=10", { waitUntil: "commit" });
  const first = await page.waitForSelector("tbody tr");
  release();
  await hydrated(page);
  await expect(page.locator("tbody tr")).toHaveCount(10);
  expect(await first.evaluate((row) => row.isConnected)).toBe(false);
  // Svelte repairs the block and says nothing, so silence proves no match:
  // the first test compares the elements themselves.
  expect(said).toEqual([]);
  expect(asked).toEqual([]);
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { open } from "./harness.mjs";

/** The name or the control id of what has the focus, in any root. */
const readFocus = (page) =>
  page.evaluate(() => {
    let at = document.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    return at.dataset.control ?? (at.id || at.textContent || at.localName);
  });
const clean = (view) => assert.deepEqual([view.errors, view.logged], [[], []]);

describe("the table over a loaded answer", () => {
  it("draws the same page on the server and in the browser, asking for nothing", async () => {
    const view = await open("/bar?sort=score__desc&page=2&size=25", {
      held: true,
    });
    const { page } = view;
    const read = () =>
      page.locator("ds-data-table table").evaluate((table) => ({
        tracks: table.style.getPropertyValue("--columns"),
        rows: [...table.tBodies[0].rows].map((row) => row.textContent.trim()),
      }));
    const row = await page.locator("tbody tr").nth(12).elementHandle();
    const sent = await read();
    assert.equal(sent.rows.length, 25);
    assert.match(sent.tracks, /^minmax\(80px, 1fr\)/);
    await view.hydrated();
    await page.waitForTimeout(100);
    const drawn = await read();
    assert.deepEqual(drawn.rows, sent.rows);
    assert.match(drawn.tracks, /^[\d.]+px/);
    assert.ok(await row.evaluate((node) => node.isConnected));
    assert.deepEqual(view.requests, []);
    clean(view);
    await view.close();
  });

  it("draws a failed answer, and the rows once a refresh brings them", async () => {
    const view = await open("/bar?fail=1", { held: true });
    const { page } = view;
    const status = page.locator("ds-data-table tbody [role=status]");
    const sent = await status.innerText();
    assert.match(sent, /the list is down/);
    await view.release();
    await page.waitForFunction(() => window.spike !== undefined);
    await page.waitForTimeout(50);
    assert.equal(await status.innerText(), sent);
    assert.deepEqual(view.requests, []);
    await page.route("**/api/cves*", (route) =>
      route.continue({ url: route.request().url().replace("fail=1", "x=1") }),
    );
    await page.evaluate(() => window.spike.provider.refresh());
    await page.waitForFunction(
      () =>
        document
          .querySelector("ds-data-table")
          .shadowRoot.querySelectorAll("tbody input").length === 50,
    );
    assert.equal(view.requests.length, 1);
    clean(view);
    await view.close();
  });
});

describe("a column's edge", () => {
  const measure = (page, name) =>
    page
      .locator(`th[data-control="heading:${name}"]`)
      .evaluate((cell) => Math.round(cell.getBoundingClientRect().width));
  const start = async () => {
    const view = await open("/bar");
    await view.hydrated();
    const { page } = view;
    const edge = page.locator('[data-control="resize:package"]');
    await edge.waitFor();
    const box = await edge.boundingBox();
    const at = [box.x + box.width / 2, box.y + box.height / 2];
    return { view, page, edge, at, before: await measure(page, "package") };
  };

  it("moves by drag, drawing no row until it rests", async () => {
    const { view, page, edge, at, before } = await start();
    const [x, y] = at;
    await page.mouse.move(x, y);
    await page.mouse.down();
    const renders = () => page.evaluate(() => window.spike.stats.tableRenders);
    const drawn = await renders();
    await page.mouse.move(x + 30, y, { steps: 5 });
    await page.waitForTimeout(50);
    assert.equal(await measure(page, "package"), before + 30);
    assert.equal(await renders(), drawn);
    await page.mouse.up();
    await page.waitForTimeout(50);
    assert.equal(await measure(page, "package"), before + 30);
    assert.equal(await edge.getAttribute("aria-valuenow"), String(before + 30));
    clean(view);
    await view.close();
  });

  it("moves by arrow keys, no less than its least width", async () => {
    const { view, page, edge, before } = await start();
    await edge.focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(50);
    assert.equal(await measure(page, "package"), before + 16);
    for (let press = 0; press < 40; press += 1)
      await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(50);
    assert.equal(await measure(page, "package"), 80);
    assert.equal(await readFocus(page), "resize:package");
    clean(view);
    await view.close();
  });

  it("goes where the next press lands in the header, which sorts nothing", async () => {
    const { view, page, at } = await start();
    const [x, y] = at;
    await page.mouse.click(x, y);
    await page.getByText(/Package/).nth(1).waitFor();
    // Before the press: the table then scrolls to keep the edge in it.
    const left = await page
      .locator('th[data-control="heading:package"]')
      .evaluate((cell) => cell.getBoundingClientRect().left);
    const target = await page.locator("#header-score").boundingBox();
    await page.mouse.click(target.x + 5, target.y + 5);
    await page.waitForTimeout(50);
    const width = await measure(page, "package");
    // Firefox places a text at a part of a pixel.
    assert.ok(Math.abs(width - (target.x + 5 - left)) <= 1);
    assert.doesNotMatch(page.url(), /sort=/);
    await page.locator("#header-score").click();
    await page.waitForURL(/sort=score/);
    clean(view);
    await view.close();
  });
});

describe("the sort panel", () => {
  it("moves and removes terms by keys, the focus on what is left", async () => {
    const view = await open("/bar?sort=id__asc&sort=score__desc");
    const { page } = view;
    await view.hydrated();
    await page.locator('[data-control="score:up"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/sort=score__desc&sort=id__asc/);
    assert.equal(await readFocus(page), "score:remove");
    await page.keyboard.press("Enter");
    await page.waitForURL((url) => !url.search.includes("score"));
    assert.equal(await readFocus(page), "id:remove");
    await page.keyboard.press("Enter");
    await page.waitForURL((url) => !url.search.includes("sort="));
    assert.equal(await readFocus(page), "panel");
    clean(view);
    await view.close();
  });

  it("keeps the focus on a link taken before scripts ran", async () => {
    const view = await open("/bar?sort=id__asc&sort=score__desc", {
      held: true,
    });
    await view.page.locator('a[data-control="score:up"]').focus();
    await view.hydrated();
    assert.equal(await readFocus(view.page), "score:up");
    clean(view);
    await view.close();
  });
});

describe("the saved views", () => {
  it("are saved, opened again after a reload, renamed and deleted", async () => {
    const view = await open("/bar?priority=critical");
    const { page } = view;
    await view.hydrated();
    const views = page.locator("ds-data-views-saved-views");
    const picker = views.locator("#view");
    await views.getByRole("button", { name: "Save as…" }).click();
    await page.keyboard.press("Escape");
    assert.equal(await readFocus(page), "open-save-as");
    await views.getByRole("button", { name: "Save as…" }).click();
    assert.equal(await readFocus(page), "save-as-name");
    await page.keyboard.type("Critical");
    await page.keyboard.press("Enter");
    await page.waitForURL(/view=/);
    assert.equal(await readFocus(page), "open-save-as");
    const id = await picker.inputValue();
    await page.reload();
    await view.hydrated();
    await page.waitForFunction(
      (id) =>
        document
          .querySelector("ds-data-views-saved-views")
          .shadowRoot.querySelector("#view")?.value === id,
      id,
    );
    await views.getByRole("button", { name: "Rename…" }).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Worst");
    await page.keyboard.press("Enter");
    await views.getByText('Worst', { exact: false }).first().waitFor({ state: "attached" });
    await views.locator("#rename").waitFor({ state: "hidden" });
    assert.equal(await readFocus(page), "open-rename");
    await views.getByRole("button", { name: "Delete…" }).click();
    assert.equal(await readFocus(page), "Cancel");
    await views.getByRole("button", { name: "Delete view" }).click();
    await page.waitForURL((url) => !url.search.includes("view="));
    await page.waitForTimeout(50);
    assert.equal(await readFocus(page), "view");
    assert.match(page.url(), /priority=critical/);
    clean(view);
    await view.close();
  });
});

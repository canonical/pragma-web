import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { open } from "./harness.mjs";

/** The name or the control id of what has the focus, in any root. */
const readFocus = (page) =>
  page.evaluate(() => {
    let at = document.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    return at.dataset.control ?? at.ariaLabel ?? at.id ?? at.localName;
  });
const clean = (view) => assert.deepEqual([view.errors, view.logged], [[], []]);

describe("the query bar", () => {
  it("builds a clause by keys, edits it and removes it", async () => {
    const view = await open("/bar");
    const { page } = view;
    await view.hydrated();
    await page.getByRole("combobox", { name: /Filter|Search/ }).first().click();
    await page.keyboard.type("Score");
    await page.getByRole("option").first().waitFor();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.keyboard.type("9");
    await page.keyboard.press("Enter");
    await page.waitForURL(/score/);
    const chip = page.locator(".chip");
    assert.equal(await chip.count(), 1);
    await chip.locator("button.segment").last().click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("8");
    await page.keyboard.press("Enter");
    await page.waitForURL(/8/);
    await chip.locator("button").last().click();
    await page.waitForFunction(() => !location.search.includes("score"));
    assert.equal(await chip.count(), 0);
    assert.equal(await readFocus(page), "entry");
    clean(view);
    await view.close();
  });

  it("keeps what was typed before scripts ran, and the server's nodes", async () => {
    const view = await open("/bar?score__gte=9", { held: true });
    const { page } = view;
    const entry = page.locator("ds-data-views-query-bar .toolbar > input");
    const node = await entry.elementHandle();
    await entry.click();
    await page.keyboard.type("linux");
    await view.hydrated();
    await page.waitForTimeout(50);
    assert.ok(await node.evaluate((input) => input.isConnected));
    assert.equal(await entry.inputValue(), "linux");
    assert.equal(await readFocus(page), "entry");
    await page.keyboard.press("Enter");
    await page.waitForURL(/q=linux/);
    clean(view);
    await view.close();
  });

  it("filters from a quick filter's panel, whose Escape gives the focus back", async () => {
    const view = await open("/bar");
    const { page } = view;
    await view.hydrated();
    const trigger = page.locator("#priority-trigger");
    await trigger.click();
    await page.getByRole("checkbox", { name: "critical" }).check();
    await page.waitForURL(/priority=critical/);
    await page.keyboard.press("Escape");
    assert.equal(await readFocus(page), "priority-trigger");
    // The platform tells of a toggle in a later task.
    await page.locator('#priority-trigger[aria-expanded="false"]').waitFor();
    clean(view);
    await view.close();
  });

  it("filters without scripts, by the entry, a panel and a chip's link", async () => {
    const { page, close } = await open("/bar", { javaScriptEnabled: false });
    await page.locator("#priority-trigger").click();
    await page.getByRole("checkbox", { name: "critical" }).check();
    await page
      .locator("#priority-panel")
      .getByRole("button", { name: /apply/i })
      .click();
    await page.waitForURL(/priority=critical/);
    await page.locator(".toolbar > input").fill("linux");
    await page.keyboard.press("Enter");
    await page.waitForURL(/q=linux/);
    await page.locator(".chip a").first().click();
    await page.waitForURL((url) => !url.search.includes("priority"));
    assert.match(page.url(), /q=linux/);
    await close();
  });
});

describe("the columns' menus", () => {
  it("move, hide and show columns, the focus on what is left", async () => {
    const view = await open("/bar");
    const { page } = view;
    await view.hydrated();
    const headers = () =>
      page
        .locator("ds-data-table thead th[data-control]")
        .evaluateAll((all) => all.map((one) => one.dataset.control));
    const menu = (name) => page.locator(`[popovertarget="menu-${name}"]`);
    await menu("score").click();
    await page.getByRole("menuitem", { name: "Move column left" }).click();
    assert.deepEqual((await headers()).slice(2, 4), [
      "heading:score",
      "heading:priority",
    ]);
    assert.equal(await readFocus(page), "menu-score");
    await menu("score").click();
    await page.getByRole("menuitem", { name: "Hide column" }).click();
    assert.equal((await headers()).includes("heading:score"), false);
    await page.getByRole("button", { name: "Table settings" }).click();
    await page.getByRole("menuitem", { name: /show.*Score/i }).click();
    assert.equal((await headers()).includes("heading:score"), true);
    assert.equal(await readFocus(page), "table-settings");
    clean(view);
    await view.close();
  });
});

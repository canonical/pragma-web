import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { browserName, open, readAccessibility } from "./harness.mjs";

for (const path of ["/", "/one"]) {
  describe(`with scripts off, ${path}`, () => {
    it("filters, sorts, resizes and pages, each keeping the rest", async () => {
      const { page, requests, close } = await open(path, {
        javaScriptEnabled: false,
      });
      assert.equal(await page.locator("tbody tr").count(), 50);
      await page.getByLabel("high").check();
      await page.getByLabel("low").check();
      await page.getByRole("button", { name: "Apply filters" }).click();
      await page.waitForURL(/priority=high&priority=low/);
      assert.match(await page.getByRole("status").innerText(), /160/);
      await page.getByRole("link", { name: "CVE", exact: true }).click();
      await page.waitForURL(/sort=id__asc/);
      await page.getByLabel("Rows per page").selectOption("25");
      await page.locator("nav button").click();
      await page.waitForURL(/size=25/);
      await page.getByRole("link", { name: "Next page" }).click();
      await page.waitForURL(/page=2/);
      const query = new URL(page.url()).searchParams;
      assert.deepEqual(query.getAll("priority"), ["high", "low"]);
      assert.equal(query.get("sort"), "id__asc");
      assert.equal(await page.locator("tbody tr").count(), 25);
      assert.ok(await page.getByLabel("high").isChecked());
      assert.ok(!(await page.getByLabel("critical").isChecked()));
      assert.equal(
        await page.locator('th[aria-sort="ascending"]').innerText(),
        "CVE▲",
      );
      assert.equal(requests.length, 0);
      await close();
    });
  });

  describe(`hydration, ${path}`, () => {
    it("keeps the server's nodes, asks for nothing and reports nothing", async () => {
      const view = await open(path, { held: true });
      const row = await view.page.locator("tbody tr").nth(30).elementHandle();
      const text = await row.innerText();
      await view.hydrated();
      assert.ok(await row.evaluate((node) => node.isConnected));
      assert.equal(await row.innerText(), text);
      await view.page.waitForTimeout(100);
      assert.deepEqual(view.requests, []);
      assert.deepEqual(view.errors, []);
      await view.close();
    });

    it("keeps focus on a sort link taken before scripts run", async () => {
      const view = await open(path, { held: true });
      await view.page.locator("#header-score").focus();
      await view.hydrated();
      assert.ok(
        await view.page
          .locator("#header-score")
          .evaluate((node) => node.matches(":focus")),
      );
      await view.close();
    });
  });
}

describe("with scripts on", () => {
  it("filters, sorts and pages in place, one request each, and goes back", async () => {
    const view = await open("/");
    const { page, requests } = view;
    await view.hydrated();
    await page.evaluate(() => {
      window.sameDocument = true;
    });
    await page.getByLabel("high").check();
    await page.getByText("out of 80").waitFor();
    await page.locator("#header-score").click();
    await page
      .locator('th[aria-sort="ascending"]', { hasText: "Score" })
      .waitFor();
    assert.ok(
      await page
        .locator("#header-score")
        .evaluate((node) => node.matches(":focus")),
    );
    await page.getByRole("link", { name: "Next page" }).click();
    await page.getByText("51–80").waitFor();
    assert.match(page.url(), /priority=high.*sort=score__asc.*page=2/);
    assert.equal(requests.length, 3);
    await page.goBack();
    await page.goBack();
    await page.goBack();
    await page.getByText("out of 400").waitFor();
    assert.ok(!(await page.getByLabel("high").isChecked()));
    assert.ok(await page.evaluate(() => window.sameDocument));
    assert.deepEqual(view.errors, []);
    await view.close();
  });

  it("swaps the sort link for a button and hands the focus over", async () => {
    const view = await open("/button", { held: true });
    await view.page.locator("a#header-score").focus();
    await view.hydrated();
    await view.page.locator("button#header-score").waitFor();
    assert.ok(
      await view.page
        .locator("button#header-score")
        .evaluate((node) => node.matches(":focus")),
    );
    await view.close();
  });

  it("applies a box ticked and a size chosen before scripts ran", async () => {
    const view = await open("/", { held: true });
    await view.page.getByLabel("high").check();
    await view.page.getByLabel("low").check();
    await view.page.getByLabel("Rows per page").selectOption("25");
    await view.hydrated();
    await view.page.getByText("Showing 1–25 out of 160").waitFor();
    assert.ok(await view.page.getByLabel("high").isChecked());
    assert.match(view.page.url(), /priority=high&priority=low/);
    await view.close();
  });

  it("draws a part again when it hydrates after the provider moved", async () => {
    const view = await open("/", {
      change: (body) =>
        body.replace(
          "<ds-pagination-bar",
          "<ds-pagination-bar defer-hydration",
        ),
    });
    const { page } = view;
    await view.hydrated();
    await page.getByLabel("high").check();
    await page.waitForFunction(
      () =>
        window.spike.provider.state.get().result.counts.matched.value === 80,
    );
    const status = page.locator("ds-pagination-bar").getByRole("status");
    assert.match(await status.innerText(), /out of 400/);
    await page.locator("ds-pagination-bar").evaluate((bar) => {
      bar.removeAttribute("defer-hydration");
    });
    await page.getByText("out of 80").waitFor();
    assert.equal(await page.locator("ds-pagination-bar nav").count(), 1);
    assert.deepEqual(view.errors, []);
    await view.close();
  });

  it("draws a value that differs from the server's without a word", async () => {
    const view = await open("/", {
      change: (body) => {
        const [markup, state] = body.split('id="dataviews-state"');
        return `${markup}id="dataviews-state"${state.replace('"package":"nfdump"', '"package":"changed"')}`;
      },
    });
    await view.hydrated();
    const held = await view.page.evaluate(
      () =>
        window.spike.provider.rows
          .get()
          .entries.find(({ record }) => record.package === "changed")?.id,
    );
    assert.ok(held);
    const drawn = await view.page
      .locator("tbody tr", { hasText: held })
      .innerText();
    console.log(
      `mismatch: provider says changed, page says ${JSON.stringify(drawn)}, errors ${view.errors.length}`,
    );
    assert.match(drawn, /nfdump/);
    await view.close();
  });

  for (const [path, renders, rows] of [
    ["/", 0, 0],
    ["/host", 1, 50],
  ]) {
    it(`selecting one row on ${path} runs ${renders} element renders and ${rows} row templates`, async () => {
      const view = await open(path);
      await view.hydrated();
      const seen = await view.page.evaluate(async () => {
        const table = document.querySelector("ds-data-table");
        await table.updateComplete;
        let mutations = 0;
        const observer = new MutationObserver((records) => {
          mutations += records.length;
        });
        observer.observe(table.shadowRoot, {
          subtree: true,
          attributes: true,
          childList: true,
          characterData: true,
        });
        const { stats, provider } = window.spike;
        const before = { ...stats };
        const [, id] = provider.rows.get().ids;
        const start = performance.now();
        provider.selection.toggle(id);
        await table.updateComplete;
        const ms = performance.now() - start;
        await new Promise(requestAnimationFrame);
        return {
          tableRenders: stats.tableRenders - before.tableRenders,
          rowTemplates: stats.rowTemplates - before.rowTemplates,
          mutations,
          ms,
          selected: table.shadowRoot.querySelectorAll(
            'tr[aria-selected="true"]',
          ).length,
          checked: table.shadowRoot.querySelectorAll("tbody input:checked")
            .length,
          mixed: table.shadowRoot.querySelector("thead input").indeterminate,
        };
      });
      console.log(path, JSON.stringify(seen));
      assert.equal(seen.tableRenders, renders);
      assert.equal(seen.rowTemplates, rows);
      assert.deepEqual([seen.selected, seen.checked, seen.mixed], [1, 1, true]);
      await view.close();
    });
  }

  it("draws a custom cell through slots only as fast as the page redraws them", async () => {
    const view = await open("/slots");
    await view.hydrated();
    const light = () =>
      view.page.evaluate(() => ({
        children: document.querySelector("ds-data-table").children.length,
        filled: [
          ...document
            .querySelector("ds-data-table")
            .shadowRoot.querySelectorAll("slot"),
        ].filter((slot) => slot.assignedElements().length === 1).length,
      }));
    assert.deepEqual(await light(), { children: 50, filled: 50 });
    await view.page.evaluate(() => {
      window.spike.provider.navigateWindow({ page: 2, cursor: null });
    });
    await view.page.waitForFunction(
      () =>
        window.spike.provider.state.get().result.status === "ready" &&
        window.spike.provider.state.get().window.page === 2,
    );
    await view.page.waitForTimeout(50);
    assert.deepEqual(await light(), { children: 50, filled: 50 });
    assert.deepEqual(view.errors, []);
    await view.close();
  });
});

describe("accessibility", { skip: browserName !== "chromium" }, () => {
  it("exposes the whole table from one shadow root", async () => {
    const view = await open("/?sort=score__desc&size=25");
    await view.hydrated();
    const nodes = await readAccessibility(view.page);
    const count = (role) => nodes.filter((node) => node.role === role).length;
    console.log(
      JSON.stringify({
        table: count("table"),
        row: count("row"),
        columnheader: count("columnheader"),
        cell: count("cell"),
      }),
    );
    assert.equal(nodes.find(({ role }) => role === "table").name, "CVEs");
    assert.deepEqual(
      [count("row"), count("columnheader"), count("cell")],
      [26, 6, 150],
    );
    const score = nodes.find(
      ({ role, name }) => role === "link" && name.startsWith("Score"),
    );
    assert.equal(score.description, "descending");
    const header = nodes.find(
      ({ role, name }) => role === "columnheader" && name.startsWith("Score"),
    );
    console.log(JSON.stringify(header));
    assert.ok(
      nodes.some(({ role, name }) => role === "group" && name === "Priority"),
    );
    assert.ok(
      nodes.some(({ role, name }) => role === "checkbox" && name === "high"),
    );
    assert.ok(
      nodes.some(
        ({ role, name }) => role === "combobox" && name === "Rows per page",
      ),
    );
    await view.close();
  });
});

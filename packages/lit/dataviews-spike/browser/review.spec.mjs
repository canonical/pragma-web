/** One test for each finding of the review that a browser decides. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { open } from "./harness.mjs";

describe("a table with a provider of its own", () => {
  it("gives its cells its own selection and scope, never the outer root's", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const { createItems, markColumns } = window.lab;
      const settle = () => new Promise((done) => setTimeout(done, 20));
      const [outer, inner] = [createItems("a"), createItems("a")];
      const run = async (mark, parent) => {
        const table = document.createElement("ds-data-table");
        Object.assign(table, { provider: inner, columns: markColumns(mark) });
        parent.append(table);
        await settle();
        const tag = { observe: "b", element: "lab-mark", old: "lab-old-mark" };
        const read = () =>
          [...table.shadowRoot.querySelectorAll(tag[mark])]
            .map((one) => (one.shadowRoot ?? one).textContent)
            .join();
        inner.store.selection.clear();
        outer.store.selection.clear();
        outer.store.selection.toggle("a1");
        await settle();
        const outerOnly = read();
        inner.store.selection.toggle("a2");
        await settle();
        return [outerOnly, read()];
      };
      const root = document.createElement("ds-data-views");
      root.provider = outer;
      document.body.append(root);
      const result = {};
      for (const mark of ["observe", "element", "old"]) {
        result[mark] = [await run(mark, document.body), await run(mark, root)];
      }
      return result;
    });
    const right = ["no,no,no", "no,yes,no"];
    assert.deepEqual(seen, {
      observe: [right, right],
      element: [right, right],
      old: [right, right],
    });
    assert.deepEqual([view.errors, view.logged], [[], []]);
    await view.close();
  });
});

describe("the value controller", () => {
  it("compares with what the host last drew, and catches up when put back", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const settle = () => new Promise((done) => setTimeout(done, 10));
      const element = document.createElement("lab-value");
      element.provider = window.lab.createItems("a");
      const readsMade = element.reads.length;
      document.body.append(element);
      const readsConnected = element.reads.length;
      const release = element.provider.observe();
      await settle();
      const texts = [];
      const read = () => texts.push(element.shadowRoot.textContent);
      read();
      // `select` reads another row: a sort that brings back the first
      // answer's value to this row must still be seen.
      element.row = 2;
      await settle();
      read();
      element.provider.store.query.setSort([{ field: "id", direction: "desc" }]);
      await settle();
      read();
      element.remove();
      element.provider.store.query.setSort([{ field: "id", direction: "asc" }]);
      await settle();
      document.body.append(element);
      await settle();
      read();
      const { renders } = element;
      element.remove();
      document.body.append(element);
      await settle();
      release();
      return {
        texts,
        reads: [readsMade, readsConnected],
        idle: element.renders - renders,
      };
    });
    assert.deepEqual(seen, {
      texts: ["a1", "a3", "a1", "a3"],
      reads: [0, 0],
      idle: 0,
    });
    assert.deepEqual(view.errors, []);
    await view.close();
  });
});

describe("the order of definitions", () => {
  it("answers an element defined before the root, and reports none", async () => {
    const view = await open("/early/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const settle = () => new Promise((done) => setTimeout(done, 20));
      document.body.insertAdjacentHTML(
        "beforeend",
        "<ds-data-views><app-early></app-early></ds-data-views><app-early></app-early>",
      );
      const [inside, outside] = document.querySelectorAll("app-early");
      await settle();
      const before = inside.shadowRoot.textContent;
      await window.early.defineRoot();
      const { createItems } = await window.early.loadLab();
      document.querySelector("ds-data-views").provider = createItems(
        "a",
        window.early.collection,
      );
      await settle();
      return [before, inside, outside].map((one) =>
        typeof one === "string" ? one : one.shadowRoot.textContent,
      );
    });
    assert.deepEqual(seen, ["", "a1,a2,a3", ""]);
    assert.deepEqual(view.errors, []);
    assert.equal(view.logged.length, 1);
    assert.match(view.logged[0], /^<app-early> has no provider/);
    await view.close();
  });
});

describe("the table's settings", () => {
  const draw = async (path) => {
    const view = await open(path);
    await view.ready();
    const read = () =>
      view.page.evaluate(
        () =>
          document
            .querySelector("ds-data-table")
            .shadowRoot.querySelector("ds-data-table-settings-menu").shadowRoot
            ?.textContent ?? null,
      );
    const define = async () => {
      await view.page.evaluate(async () => {
        // Both first, so the table has its provider in the task it is defined.
        const { createItems } = await window.early.loadLab();
        await window.early.defineTable();
        const table =
          document.querySelector("ds-data-table") ??
          document.createElement("ds-data-table");
        Object.assign(table, {
          columns: [{ field: "id", header: "Id" }],
          provider: createItems("a"),
        });
        if (!table.isConnected) {
          table.id = "one";
          table.settings = true;
          document.body.append(table);
        }
        await new Promise((done) => setTimeout(done, 20));
      });
    };
    return { view, read, define };
  };

  it("leave an empty cell in a page without the menu, which a later import fills", async () => {
    const { view, read, define } = await draw("/early/empty");
    await define();
    assert.equal(await read(), null);
    await view.page.evaluate(async () => {
      await window.early.defineMenu();
      await new Promise((done) => setTimeout(done, 20));
    });
    assert.equal(await read(), "one: Id");
    await view.page.evaluate(async () => {
      document.querySelector("ds-data-table").id = "two";
      await new Promise((done) => setTimeout(done, 20));
    });
    assert.equal(await read(), "two: Id");
    assert.deepEqual([view.errors, view.logged], [[], []]);
    await view.close();
  });

  it("hydrate over the server's menu, whenever the page imports it", async () => {
    const { view, read, define } = await draw("/early/settings");
    assert.equal(await read(), "one: Id");
    const node = await view.page.evaluateHandle(() =>
      document
        .querySelector("ds-data-table")
        .shadowRoot.querySelector("ds-data-table-settings-menu")
        .shadowRoot.querySelector("button"),
    );
    await define();
    assert.equal(await read(), "one: Id");
    await view.page.evaluate(async () => {
      await window.early.defineMenu();
      await new Promise((done) => setTimeout(done, 20));
    });
    assert.equal(await read(), "one: Id");
    assert.equal(await node.evaluate((button) => button.isConnected), true);
    assert.deepEqual([view.errors, view.logged], [[], []]);
    await view.close();
  });
});

describe("a cell that follows its row's selection", () => {
  for (const count of [100, 1000]) {
    it(`is measured over ${count} rows`, { timeout: 180_000 }, async () => {
      const view = await open("/lab/empty");
      await view.ready();
      const seen = await view.page.evaluate(async (count) => {
        const { createMany, markColumns, LabMark } = window.lab;
        const frame = () =>
          new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
        const quiet = () => new Promise((done) => setTimeout(done, 30));
        const middle = (list) =>
          Number(list.sort((a, b) => a - b)[list.length >> 1].toFixed(1));
        const results = {};
        for (let round = 0; round < 7; round += 1) {
          for (const mark of ["none", "observe", "element", "old"]) {
            const provider = createMany(count);
            const root = document.createElement("ds-data-views");
            root.provider = provider;
            const table = document.createElement("ds-data-table");
            table.columns = markColumns(mark);
            document.body.append(root);
            const timed = async (name, act) => {
              await quiet();
              const start = performance.now();
              act();
              // Every microtask, and so every update; then the layout too.
              await new Promise((done) => {
                const { port1, port2 } = new MessageChannel();
                port1.onmessage = done;
                port2.postMessage(0);
              });
              const script = performance.now() - start;
              root.getBoundingClientRect();
              const ms = performance.now() - start;
              results[mark] ??= {};
              results[mark][name] ??= [[], []];
              if (round > 1) {
                results[mark][name][0].push(script);
                results[mark][name][1].push(ms);
              }
              await frame();
            };
            const { ids } = provider.store.result.state.get().rows;
            if (ids.length !== count) throw new Error(`${ids.length} rows`);
            await timed("draw", () => root.append(table));
            const rendered = LabMark.renders;
            await timed("one", () => provider.store.selection.toggle(ids[1]));
            if (mark === "element" && LabMark.renders - rendered !== 1)
              throw new Error("one selection drew more than one mark");
            await timed("all", () => provider.store.selection.add(ids));
            await timed("sort", () =>
              provider.store.query.setSort([{ field: "id", direction: "desc" }]),
            );
            root.remove();
          }
        }
        return Object.fromEntries(
          Object.entries(results).map(([mark, times]) => [
            mark,
            Object.fromEntries(
              Object.entries(times).map(([name, list]) => [
                name,
                list.map(middle),
              ]),
            ),
          ]),
        );
      }, count);
      console.log(count, JSON.stringify(seen));
      assert.deepEqual(view.errors, []);
      await view.close();
    });
  }
});

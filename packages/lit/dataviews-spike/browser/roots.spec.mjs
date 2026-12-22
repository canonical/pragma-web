/** What decides how the parts divide into elements: DVL2, questions 2 to 5. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { browserName, open, readAccessibility } from "./harness.mjs";

/** The query bar in three divisions, each a toolbar with a roving stop. */
const buildBars = () => {
  const draw = (host, markup) => {
    host.attachShadow({ mode: "open" }).innerHTML = markup;
    return host.shadowRoot;
  };
  const chip = (name) =>
    `<button tabindex="-1">${name}</button><button tabindex="-1" aria-label="Remove ${name}">x</button>`;
  const list = `<ul role="listbox" id="list" aria-label="Suggestions"><li role="option" id="one">One</li><li role="option" id="two">Two</li></ul>`;
  const input = (references) =>
    `<input role="combobox" aria-label="Query" aria-expanded="true" tabindex="0" ${references}>`;
  const add = (id) =>
    document.body.appendChild(
      Object.assign(document.createElement("div"), { id }),
    );

  draw(
    add("one-root"),
    `<div role="toolbar" aria-label="one-root">${chip("status")}${input('aria-controls="list" aria-activedescendant="two"')}</div>${list}`,
  );

  const nested = draw(
    add("nested"),
    `<div role="toolbar" aria-label="nested"><x-chip></x-chip><x-input></x-input></div>${list}`,
  );
  draw(nested.querySelector("x-chip"), chip("status"));
  const entry = draw(nested.querySelector("x-input"), input("")).querySelector(
    "input",
  );
  entry.ariaControlsElements = [nested.querySelector("#list")];
  entry.ariaActiveDescendantElement = nested.querySelector("#two");

  // The listbox is deeper than, or beside, the input: no reference reaches it.
  const sibling = draw(
    add("sibling"),
    `<div role="toolbar" aria-label="sibling"><x-chip></x-chip><x-input></x-input></div><x-list></x-list>`,
  );
  draw(sibling.querySelector("x-chip"), chip("status"));
  const options = draw(sibling.querySelector("x-list"), list);
  const lost = draw(sibling.querySelector("x-input"), input("")).querySelector(
    "input",
  );
  lost.ariaActiveDescendantElement = options.querySelector("#two");

  const deepItems = (root) =>
    [...root.querySelectorAll("*")].flatMap((element) =>
      element.shadowRoot
        ? deepItems(element.shadowRoot)
        : element.matches("button, input")
          ? [element]
          : [],
    );
  const deepActive = (root = document) =>
    root.activeElement?.shadowRoot
      ? (deepActive(root.activeElement.shadowRoot) ?? root.activeElement)
      : root.activeElement;
  window.bars = { deepItems, deepActive };

  for (const host of document.querySelectorAll("body > div[id]")) {
    host.shadowRoot
      .querySelector("[role=toolbar]")
      .addEventListener("keydown", (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (step === undefined) return;
        const items = deepItems(event.currentTarget);
        const next = items[items.indexOf(event.composedPath()[0]) + step];
        if (next === undefined) return;
        for (const item of items) item.tabIndex = item === next ? 0 : -1;
        next.focus();
      });
  }
};

describe("the query bar's division", () => {
  it("moves a roving stop across nested roots, read through each root", async () => {
    const view = await open("/lab/empty");
    await view.page.evaluate(buildBars);
    for (const id of ["one-root", "nested"]) {
      await view.page.locator(`#${id} input`).focus();
      const read = () =>
        view.page.evaluate((host) => {
          const toolbar = document
            .querySelector(`#${host}`)
            .shadowRoot.querySelector("[role=toolbar]");
          return {
            name:
              bars.deepActive().getAttribute("aria-label") ??
              bars.deepActive().textContent,
            stops: bars.deepItems(toolbar).filter((item) => item.tabIndex === 0)
              .length,
            // What React's roving reads, and what works in its place.
            byDocument: toolbar.contains(document.activeElement),
            byContains: toolbar.contains(bars.deepActive()),
            byFocusWithin: toolbar.matches(":focus-within"),
          };
        }, id);
      await view.page.keyboard.press("ArrowLeft");
      const first = await read();
      await view.page.keyboard.press("ArrowLeft");
      const second = await read();
      console.log(browserName, id, JSON.stringify([first, second]));
      assert.deepEqual([first.name, second.name], ["Remove status", "status"]);
      assert.equal(second.stops, 1);
      assert.equal(second.byDocument, false);
      assert.equal(second.byContains, id === "one-root");
      assert.equal(second.byFocusWithin, true);
    }
    await view.close();
  });

  it("refers to a listbox in the same root or one around it, and no other", async () => {
    const view = await open("/lab/empty");
    await view.page.evaluate(buildBars);
    const kept = await view.page.evaluate(() => {
      const read = (id) =>
        bars.deepItems(document.querySelector(id).shadowRoot).at(-1)
          .ariaActiveDescendantElement?.id ?? null;
      return {
        one: read("#one-root"),
        nested: read("#nested"),
        sibling: read("#sibling"),
      };
    });
    console.log(browserName, JSON.stringify(kept));
    assert.deepEqual(kept, { one: "two", nested: "two", sibling: null });
    if (browserName === "chromium") {
      const boxes = (await readAccessibility(view.page)).filter(
        ({ role }) => role === "combobox",
      );
      const targets = await view.page
        .context()
        .newCDPSession(view.page)
        .then(async (session) => {
          const { nodes } = await session.send("Accessibility.getFullAXTree");
          return nodes
            .filter(({ role }) => role?.value === "combobox")
            .map(
              ({ properties }) =>
                properties.find(({ name }) => name === "activedescendant")
                  ?.value.relatedNodes?.[0]?.idref ?? null,
            );
        });
      console.log("exposed", JSON.stringify(targets));
      assert.equal(boxes.length, 3);
      assert.equal(targets.filter((target) => target !== null).length, 2);
    }
    await view.close();
  });
});

describe("a filter button's panel", () => {
  it("opens from its own root and submits a form slotted whole", async () => {
    const view = await open("/lab/empty");
    await view.page.evaluate(() => {
      const bar = document.body.appendChild(document.createElement("div"));
      const root = bar.attachShadow({ mode: "open" });
      root.innerHTML = `<x-filter><form slot="panel" method="get" action="/lab/empty"><label>Cores <input name="cores" value="8"></label><x-field></x-field><button>Apply</button></form></x-filter>`;
      root.querySelector("x-filter").attachShadow({
        mode: "open",
      }).innerHTML = `<button popovertarget="panel">Cores</button><div id="panel" popover><slot name="panel"></slot></div>`;
      root.querySelector("x-field").attachShadow({
        mode: "open",
      }).innerHTML = `<input name="hidden-in-a-root" value="1">`;
    });
    const { page } = view;
    const apply = page.getByRole("button", { name: "Apply" });
    assert.equal(await apply.isVisible(), false);
    await page.getByRole("button", { name: "Cores" }).click();
    await page.getByLabel("Cores", { exact: true }).last().press("Enter");
    await page.waitForURL("**/lab/empty?*");
    console.log(browserName, page.url());
    assert.equal(new URL(page.url()).search, "?cores=8");
    await view.close();
  });

  it("opens and closes a dialog by an invoker inside one root only", async () => {
    const view = await open("/lab/empty");
    const seen = await view.page.evaluate(async () => {
      const add = (markup) => {
        const root = document.body
          .appendChild(document.createElement("div"))
          .attachShadow({ mode: "open" });
        root.innerHTML = markup;
        return root;
      };
      const invoker = `<button command="show-modal" commandfor="sheet">Filters</button>`;
      const together = add(`${invoker}<dialog id="sheet">Sheet</dialog>`);
      const apart = add(invoker);
      const other = add(`<dialog id="sheet">Sheet</dialog>`);
      together.querySelector("button").click();
      apart.querySelector("button").click();
      await new Promise((done) => setTimeout(done, 50));
      return {
        supported: "commandForElement" in HTMLButtonElement.prototype,
        together: together.querySelector("dialog").open,
        apart: other.querySelector("dialog").open,
      };
    });
    console.log(browserName, JSON.stringify(seen));
    assert.equal(seen.together, seen.supported);
    assert.equal(seen.apart, false);
    await view.close();
  });
});

describe("a custom cell's style", () => {
  it("comes from the root that holds the table, through `part`", async () => {
    const view = await open("/lab/empty");
    const seen = await view.page.evaluate(() => {
      const sheet = document.createElement("style");
      sheet.textContent = `x-table::part(status) { color: rgb(1, 2, 3); } span { color: rgb(9, 9, 9); } :root { --tone: rgb(4, 5, 6); }`;
      document.head.append(sheet);
      const cells = `<table><tr><td><span part="status">broken</span><b style="color: var(--tone)">x</b></td></tr></table>`;
      const add = (parent) => {
        const table = parent.appendChild(document.createElement("x-table"));
        table.attachShadow({ mode: "open" }).innerHTML = cells;
        return table.shadowRoot;
      };
      const color = (root, selector) =>
        getComputedStyle(root.querySelector(selector)).color;
      const inPage = add(document.body);
      const app = document.body
        .appendChild(document.createElement("x-app"))
        .attachShadow({ mode: "open" });
      const beyond = add(app);
      const before = color(beyond, "span");
      app.append(
        Object.assign(document.createElement("style"), {
          textContent: `x-table::part(status) { color: rgb(7, 8, 9); }`,
        }),
      );
      return {
        inPage: color(inPage, "span"),
        token: color(inPage, "b"),
        beyond: before,
        fromItsOwnRoot: color(beyond, "span"),
      };
    });
    console.log(browserName, JSON.stringify(seen));
    assert.deepEqual(seen, {
      inPage: "rgb(1, 2, 3)",
      token: "rgb(4, 5, 6)",
      beyond: "rgb(0, 0, 0)",
      fromItsOwnRoot: "rgb(7, 8, 9)",
    });
    await view.close();
  });
});

describe("delegatesFocus", () => {
  it("moves the focus of a click on a cell's text to the first control", async () => {
    const view = await open("/lab/empty");
    await view.page.evaluate(() => {
      for (const delegatesFocus of [true, false]) {
        const host = document.body.appendChild(document.createElement("div"));
        host.id = delegatesFocus ? "delegates" : "keeps";
        host.attachShadow({
          mode: "open",
          delegatesFocus,
        }).innerHTML = `<table><tr><td><input type="checkbox" aria-label="All"></td><td class="text">web-1</td><td><button>Menu</button></td></tr></table>`;
      }
    });
    const press = async (id) => {
      await view.page.locator(`#${id} button`).focus();
      await view.page.locator(`#${id} .text`).click();
      return view.page.evaluate(
        (host) =>
          document.querySelector(`#${host}`).shadowRoot.activeElement
            ?.localName ?? null,
        id,
      );
    };
    const fromOutside = await (async () => {
      await view.page.locator("#keeps button").focus();
      await view.page.locator("#delegates .text").click();
      return view.page.evaluate(
        () =>
          document.querySelector("#delegates").shadowRoot.activeElement
            ?.localName ?? null,
      );
    })();
    const seen = {
      fromOutside,
      delegates: await press("delegates"),
      keeps: await press("keeps"),
    };
    console.log(browserName, JSON.stringify(seen));
    assert.equal(seen.fromOutside, "input");
    assert.equal(seen.keeps, null);
    await view.close();
  });
});

describe("the announcer", () => {
  it("speaks in the root that acted, from a region that was there before", async () => {
    const view = await open("/lab/empty");
    const seen = await view.page.evaluate(() => {
      class Root extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({
            mode: "open",
          }).innerHTML = `<style>:host { display: contents }</style><slot></slot><div aria-live="polite" aria-relevant="additions"></div>`;
          // Stands in for the context's scope: the nearest root's own.
          this.addEventListener("say", (event) => {
            event.stopPropagation();
            this.shadowRoot.querySelector("[aria-live]").append(event.detail);
          });
        }
      }
      customElements.define("x-root", Root);
      document.body.innerHTML = `<x-root id="a"><button>a</button><x-root id="b"><button>b</button></x-root></x-root>`;
      const press = (id) =>
        document.querySelector(`#${id} > button`).dispatchEvent(
          new CustomEvent("say", {
            detail: `sorted by ${id}`,
            bubbles: true,
            composed: true,
          }),
        );
      press("b");
      const read = (id) =>
        document.querySelector(`#${id}`).shadowRoot.querySelector("[aria-live]")
          .textContent;
      return { a: read("a"), b: read("b") };
    });
    assert.deepEqual(seen, { a: "", b: "sorted by b" });
    if (browserName === "chromium") {
      const live = (await readAccessibility(view.page)).filter(
        ({ properties }) => properties.live === "polite",
      );
      console.log(JSON.stringify(live.map(({ role, name }) => [role, name])));
      assert.ok(live.length > 0);
    }
    await view.close();
  });
});

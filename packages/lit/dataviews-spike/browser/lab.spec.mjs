import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { browserName, open, readAccessibility } from "./harness.mjs";

describe("custom elements inside a table", () => {
  it("are moved out of it by the parser, in light and shadow DOM", async () => {
    const view = await open("/lab/rows");
    const seen = await view.page.evaluate(() => {
      const table = document.querySelector("#row-elements");
      const shadow = document.querySelector("#shadow").shadowRoot;
      return {
        light: {
          inTable: table.querySelectorAll("lab-row").length,
          impliedRows: table.rows.length,
          before: table.previousElementSibling?.outerHTML ?? null,
        },
        shadow: {
          inTable: shadow.querySelectorAll("table lab-row").length,
          before:
            shadow.querySelector("table").previousElementSibling?.localName ??
            null,
        },
      };
    });
    console.log(JSON.stringify(seen));
    assert.equal(seen.light.inTable, 0);
    assert.equal(seen.shadow.inTable, 0);
    await view.close();
  });

  it("cannot be attached to a tr, and `is` is not everywhere", async () => {
    const view = await open("/lab/empty");
    const seen = await view.page.evaluate(() => {
      const attempt = (run) => {
        try {
          return String(run());
        } catch (error) {
          return error.name;
        }
      };
      class Row extends HTMLTableRowElement {
        connectedCallback() {
          this.upgraded = true;
        }
      }
      attempt(() =>
        customElements.define("lab-is-row", Row, { extends: "tr" }),
      );
      const body = document.createElement("tbody");
      body.innerHTML = '<tr is="lab-is-row"></tr>';
      document.body.append(Object.assign(document.createElement("table"), {}));
      document.querySelector("table").append(body);
      return {
        trShadow: attempt(() =>
          document.createElement("tr").attachShadow({ mode: "open" }),
        ),
        tdShadow: attempt(() =>
          document.createElement("td").attachShadow({ mode: "open" }),
        ),
        isUpgraded: body.firstElementChild.upgraded === true,
      };
    });
    console.log(browserName, JSON.stringify(seen));
    assert.equal(seen.trShadow, "NotSupportedError");
    assert.equal(seen.isUpgraded, browserName !== "webkit");
    await view.close();
  });

  it("lose the row role when a script places them, unless given it by ARIA", {
    skip: browserName !== "chromium",
  }, async () => {
    const view = await open("/lab/empty");
    await view.page.evaluate(() => {
      const styles = {
        native: null,
        plain: "",
        contents: "display: contents",
        row: "display: table-row",
        aria: "display: table-row",
      };
      for (const [name, style] of Object.entries(styles)) {
        const table = document.createElement("table");
        table.setAttribute("aria-label", name);
        table.innerHTML =
          "<thead><tr><th scope=col>Name</th><th scope=col>Value</th></tr></thead><tbody></tbody>";
        const row = document.createElement(style === null ? "tr" : "lab-row");
        if (style) row.style = style;
        if (name === "aria") row.setAttribute("role", "row");
        row.innerHTML = "<p></p><p></p>";
        row.replaceChildren(
          ...["one", "two"].map((text) =>
            Object.assign(document.createElement("td"), { textContent: text }),
          ),
        );
        table.tBodies[0].append(row);
        document.body.append(table);
      }
    });
    const nodes = await readAccessibility(view.page);
    const trees = {};
    let current;
    for (const { role, name } of nodes) {
      if (role === "table") trees[(current = name)] = {};
      else if (current && /row|cell|columnheader/i.test(role))
        trees[current][role] = (trees[current][role] ?? 0) + 1;
    }
    console.log(JSON.stringify(trees));
    assert.equal(trees.native.row, 2);
    await view.close();
  });
});

describe("ids and forms across two roots", () => {
  it("work within one root and not across", async () => {
    const view = await open("/lab/ids", { javaScriptEnabled: true });
    const seen = await view.page.evaluate(() => {
      const root = (id) => document.getElementById(id).shadowRoot;
      const across = root("fields").querySelector("input");
      const within = root("together").querySelector("input");
      root("controls").getElementById("across-popover-button").click();
      root("together").querySelector("[popovertarget]").click();
      return {
        across: {
          labels: across.labels.length,
          form: across.form?.id ?? null,
          popover: root("fields")
            .querySelector("[popover]")
            .matches(":popover-open"),
        },
        within: {
          labels: within.labels.length,
          form: within.form?.id ?? null,
          popover: root("together")
            .querySelector("[popover]")
            .matches(":popover-open"),
        },
        referenceTarget: "referenceTarget" in ShadowRoot.prototype,
      };
    });
    console.log(browserName, JSON.stringify(seen));
    assert.deepEqual(seen.across, { labels: 0, form: null, popover: false });
    assert.deepEqual(seen.within, {
      labels: 1,
      form: "within-form",
      popover: true,
    });
    if (browserName === "chromium") {
      const inputs = (await readAccessibility(view.page)).filter(
        ({ role }) => role === "textbox",
      );
      console.log(
        JSON.stringify(
          inputs.map(({ name, description }) => ({ name, description })),
        ),
      );
    }
    await view.close();
  });
});

const texts = (page) =>
  page.evaluate(() => {
    const out = [];
    const walk = (node) => {
      for (const child of node.querySelectorAll("*")) {
        if (child.localName === "lab-part")
          out.push(child.shadowRoot?.textContent.trim() ?? "");
        if (child.shadowRoot && child.localName !== "lab-part")
          walk(child.shadowRoot);
      }
    };
    walk(document);
    return out;
  });

describe("provider context in the browser", () => {
  it("hydrates parts in light DOM, in another shadow root and under nested roots, once the provider is there", async () => {
    const view = await open("/lab/roots");
    await view.ready();
    const drawn = await texts(view.page);
    // The server had values; the client has no provider yet: nothing is touched.
    await view.page.waitForTimeout(50);
    assert.deepEqual(await texts(view.page), drawn);
    assert.deepEqual(view.errors, []);
    const before = await view.page.evaluateHandle(() =>
      document.querySelector("lab-part").shadowRoot.querySelector("p"),
    );
    await view.page.evaluate(() => {
      window.connect();
    });
    await view.page.waitForTimeout(50);
    assert.deepEqual(await texts(view.page), drawn);
    assert.deepEqual([...drawn].sort(), [
      "a1,a2,a3",
      "a1,a2,a3",
      "b1,b2,b3",
      "c1,c2,c3",
    ]);
    assert.ok(await before.evaluate((node) => node.isConnected));
    assert.equal(
      await view.page.evaluate(
        () => document.querySelector("lab-part").renders,
      ),
      2,
    );
    assert.deepEqual(view.errors, []);
    await view.close();
  });

  it("loses the server's nodes in a part that draws before its provider is there", async () => {
    const view = await open("/lab/ungated", { held: true });
    const { page } = view;
    await page.evaluate(() => {
      window.served = [...document.querySelectorAll("lab-ungated")].map(
        (part) => part.shadowRoot.querySelector("p"),
      );
    });
    await view.ready();
    await page.waitForTimeout(20);
    const read = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("lab-ungated")].map((part, at) => ({
          kept: window.served[at].isConnected,
          drawn: [...part.shadowRoot.querySelectorAll("p, em")].map(
            (node) => node.textContent,
          ),
        })),
      );
    const waiting = await read();
    await page.evaluate(() => {
      window.connect();
    });
    await page.waitForTimeout(50);
    const [empty, placeholder] = await read();
    console.log(
      browserName,
      JSON.stringify({ waiting, empty, placeholder, errors: view.errors }),
    );
    assert.equal(empty.kept, false);
    assert.ok(view.errors.length > 0);
    await view.close();
  });

  it("answers late children, top-layer parts and a part moved between roots", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const make = (prefix) =>
        Object.assign(document.createElement("ds-data-views"), {
          provider: window.lab.createItems(prefix),
        });
      const [a, b] = [make("a"), make("b")];
      document.body.append(a, b);
      const settle = () => new Promise((done) => setTimeout(done, 10));
      const read = (part) => part.shadowRoot.textContent.trim();
      const part = document.createElement("lab-part");
      await settle();
      a.append(part);
      await settle();
      const late = read(part);
      const popover = Object.assign(document.createElement("div"), {
        popover: "auto",
      });
      const dialog = document.createElement("dialog");
      a.append(popover, dialog);
      const inPopover = document.createElement("lab-part");
      const inDialog = document.createElement("lab-part");
      popover.append(inPopover);
      dialog.append(inDialog);
      popover.showPopover();
      dialog.showModal();
      await settle();
      const topLayer = [read(inPopover), read(inDialog)];
      dialog.close();
      b.append(part);
      await settle();
      return { late, topLayer, moved: read(part) };
    });
    assert.deepEqual(seen, {
      late: "a1,a2,a3",
      topLayer: ["a1,a2,a3", "a1,a2,a3"],
      moved: "b1,b2,b3",
    });
    assert.deepEqual(view.errors, []);
    await view.close();
  });

  it("throws for a part moved out of every root, unless it is given a provider", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const settle = () => new Promise((done) => setTimeout(done, 10));
      const provider = window.lab.createItems("a");
      const root = Object.assign(document.createElement("ds-data-views"), {
        provider,
      });
      const [lost, given] = [
        document.createElement("lab-part"),
        document.createElement("lab-part"),
      ];
      root.append(lost, given);
      document.body.append(root);
      await settle();
      given.provider = provider;
      document.body.append(lost, given);
      await settle();
      return given.shadowRoot.textContent.trim();
    });
    assert.equal(seen, "a1,a2,a3");
    assert.deepEqual(view.errors, [
      "<lab-part> must be used inside a <ds-data-views> root, or be given a provider",
    ]);
    await view.close();
  });

  it("keeps a plain ContextConsumer on the old root's value after a move out", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const kept = await view.page.evaluate(async () => {
      const settle = () => new Promise((done) => setTimeout(done, 10));
      const { LabPlain, createItems } = window.lab;
      const root = Object.assign(document.createElement("ds-data-views"), {
        provider: createItems("a"),
      });
      const plain = new LabPlain();
      root.append(plain);
      document.body.append(root);
      await settle();
      document.body.append(plain);
      await settle();
      return plain.root.value?.provider.rows.get().ids.join(",");
    });
    assert.equal(kept, "a1,a2,a3");
    await view.close();
  });

  it("refuses an element typed by another collection", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const settle = () => new Promise((done) => setTimeout(done, 10));
      const { createItems, otherItems } = window.lab;
      const typed = [];
      for (const collection of [undefined, otherItems]) {
        const root = Object.assign(document.createElement("ds-data-views"), {
          provider: createItems("a", collection),
        });
        const element = document.createElement("lab-typed");
        root.append(element);
        document.body.append(root);
        await settle();
        typed.push(element.shadowRoot.textContent.trim());
      }
      return typed;
    });
    assert.deepEqual(seen, ["a", ""]);
    assert.equal(view.errors.length, 1);
    assert.match(
      view.errors[0],
      /not the one the enclosing <ds-data-views>'s provider was built over/,
    );
    await view.close();
  });

  it("throws with no root and no provider, waits once told that one will come", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const { createItems } = window.lab;
      const add = async (parent, set = () => {}) => {
        const part = document.createElement("lab-part");
        parent.append(part);
        set(part);
        const outcome = await part.updateComplete.then(
          () => "quiet",
          (error) => error.message,
        );
        return { part, outcome };
      };
      const read = ({ part }) =>
        part.shadowRoot.querySelector("p")?.textContent ?? null;
      const forgotten = await add(document.body);
      const waiting = await add(document.body, (part) => {
        part.provider = undefined;
      });
      const sameTask = await add(document.body, (part) => {
        part.provider = createItems("s");
      });
      const root = document.createElement("ds-data-views");
      root.provider = createItems("r");
      document.body.append(root);
      const inRoot = await add(root, (part) => {
        part.provider = createItems("p");
      });
      const own = read(inRoot);
      inRoot.part.provider = undefined;
      const emptyRoot = document.createElement("ds-data-views");
      document.body.append(emptyRoot);
      const early = await add(emptyRoot);
      const before = [waiting, early].map(read);
      waiting.part.provider = createItems("w");
      forgotten.part.provider = createItems("f");
      emptyRoot.provider = createItems("e");
      await new Promise((done) => setTimeout(done, 20));
      return {
        outcomes: [forgotten, waiting, sameTask, early].map(({ outcome }) =>
          outcome.slice(0, 10),
        ),
        before,
        own,
        after: [forgotten, waiting, sameTask, inRoot, early].map(read),
      };
    });
    assert.deepEqual(seen, {
      outcomes: ["<lab-part>", "quiet", "quiet", "quiet"],
      before: [null, null],
      own: "p1,p2,p3",
      after: ["f1,f2,f3", "w1,w2,w3", "s1,s2,s3", "r1,r2,r3", "e1,e2,e3"],
    });
    await view.close();
  });

  it("shares one provider between two roots, each with its own filter records", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const provider = window.lab.createItems("a");
      const roots = [0, 1].map(() =>
        Object.assign(document.createElement("ds-data-views"), { provider }),
      );
      document.body.append(...roots);
      const [one, two] = roots.map((root) => root.scope);
      roots[0].remove();
      provider.setSort([{ field: "id", direction: "desc" }]);
      return {
        provider: one.provider === two.provider,
        inputs: one.inputs === two.inputs,
        live: provider.rows.get().ids.join(","),
      };
    });
    assert.deepEqual(seen, { provider: true, inputs: false, live: "a3,a2,a1" });
    await view.close();
  });

  it("publishes once: state changes travel through channels alone", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const provider = window.lab.createItems("a");
      const root = Object.assign(document.createElement("ds-data-views"), {
        provider,
      });
      const part = document.createElement("lab-part");
      root.append(part);
      document.body.append(root);
      const settle = () => new Promise((done) => setTimeout(done, 5));
      await settle();
      const before = { context: part.contextCalls, renders: part.renders };
      for (const direction of ["desc", "asc", "desc"]) {
        provider.setSort([{ field: "id", direction }]);
        await settle();
      }
      provider.selection.toggle("a1");
      await settle();
      return {
        before,
        after: { context: part.contextCalls, renders: part.renders },
      };
    });
    console.log(JSON.stringify(seen));
    assert.equal(seen.after.context, 1);
    assert.equal(seen.after.renders - seen.before.renders, 3);
    await view.close();
  });

  it("never answers a part upgraded before its root, except through a ContextRoot", async () => {
    const view = await open("/lab/empty");
    await view.ready();
    const seen = await view.page.evaluate(async () => {
      const { LabPlain, LabRoot, ContextRoot, createItems } = window.lab;
      const settle = () => new Promise((done) => setTimeout(done, 10));
      const run = async (tag, helped) => {
        const area = document.createElement("div");
        if (helped) new ContextRoot().attach(area);
        document.body.append(area);
        area.innerHTML = `<${tag}></${tag}>`;
        const root = area.firstElementChild;
        const plain = new LabPlain();
        root.append(plain);
        await settle();
        customElements.define(tag, class extends LabRoot {});
        root.provider = createItems("a");
        await settle();
        return plain.root.value?.provider.rows.get().ids.join(",") ?? null;
      };
      return {
        alone: await run("lab-late-alone", false),
        helped: await run("lab-late-helped", true),
      };
    });
    assert.deepEqual(seen, { alone: null, helped: "a1,a2,a3" });
    await view.close();
  });
});

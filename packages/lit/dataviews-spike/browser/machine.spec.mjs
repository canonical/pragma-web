import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { browserName, open } from "./harness.mjs";

/** A page with the element, inside another application's shadow root. */
async function mount() {
  const view = await open("/lab/empty");
  await view.ready();
  const { page } = view;
  await page.evaluate(async () => {
    document.body.innerHTML = `<button id="before">before</button><div id="app"></div><button id="after">after</button>`;
    const app = document.getElementById("app").attachShadow({ mode: "open" });
    const part = document.createElement("lab-focus");
    part.provider = window.lab.createItems("a");
    app.append(part);
    await part.updateComplete;
    await part.updateComplete;
    window.part = part;
    window.readFocus = () => {
      let at = document.activeElement;
      while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
      return (
        at.dataset.control ||
        at.id ||
        (at.getRootNode().host?.dataset.control ?? at.localName)
      );
    };
    window.ask = async (next) => {
      part.fake.set(next);
      await part.updateComplete;
      await part.updateComplete;
      return window.readFocus();
    };
  });
  const told = () =>
    page.evaluate(async () => {
      await new Promise((done) => setTimeout(done, 20));
      return window.part.fake.told.splice(0);
    });
  await told();
  return { ...view, told, focused: () => page.evaluate(() => readFocus()) };
}

describe("a machine's controller", () => {
  it("moves the focus where the machine asks, through a delegating root", async () => {
    const { page, close, errors } = await mount();
    const ask = (focus) => page.evaluate((focus) => ask({ focus }), focus);
    assert.equal(await ask({ kind: "control", id: "one" }), "one");
    assert.equal(
      await ask({ kind: "first", ids: ["gone", "field", "two"] }),
      "field",
    );
    assert.equal(await ask({ kind: "beyond", direction: "forward" }), "after");
    // The reader went elsewhere: the focus stays there.
    assert.equal(await ask({ kind: "control", id: "one" }), "after");
    await page.evaluate(() => document.activeElement.blur());
    assert.equal(await ask({ kind: "control", id: "two" }), "two");
    assert.equal(
      await ask({ kind: "beyond", direction: "backward" }),
      "before",
    );
    assert.equal(
      await page.evaluate(() => part.fake.state.get().focus),
      null,
    );
    assert.deepEqual(errors, []);
    await close();
  });

  it("keeps the focus on a control drawn again as another element", async () => {
    const { page, close, focused } = await mount();
    await page.evaluate(() => ask({ focus: { kind: "control", id: "two" } }));
    await page.evaluate(() => ask({ drawn: false }));
    assert.equal(await focused(), "two");
    assert.equal(
      await page.evaluate(
        () => part.shadowRoot.activeElement.localName,
      ),
      "a",
    );
    await close();
  });

  it("tells which control has the focus, and when it left", async () => {
    const { page, close, told } = await mount();
    await page.locator("[data-control=one]").focus();
    assert.deepEqual(await told(), ["arrive one"]);
    await page.locator("lab-field[data-control=field] input").click();
    assert.deepEqual(await told(), ["arrive field"]);
    await page.locator("#after").focus();
    // Once for each root around the control: the core's watch hears them all.
    assert.deepEqual([...new Set(await told())], ["leave"]);
    await close();
  });

  it("rests while its element is out of the page, and follows it back", async () => {
    const { page, close, told } = await mount();
    await page.evaluate(() => part.remove());
    assert.deepEqual(await told(), ["rest"]);
    await page.evaluate(async () => {
      document.body.append(part);
      await part.updateComplete;
    });
    assert.deepEqual(await told(), ["observe"]);
    await page.locator("[data-control=one]").focus();
    assert.deepEqual(await told(), ["arrive one"]);
    await close();
  });
});

describe("the focus a closed layer had", () => {
  it("is lost by the platform inside a shadow root", async () => {
    const view = await open("/lab/empty");
    const seen = await view.page.evaluate(async () => {
      document.body.innerHTML = `<div id="host"></div>`;
      const root = document
        .getElementById("host")
        .attachShadow({ mode: "open" });
      root.innerHTML = `<button id="p" popovertarget="panel">p</button><div id="panel" popover><button id="in">in</button></div><button id="d">d</button><dialog><button>in</button></dialog>`;
      const read = () => root.activeElement?.id ?? document.activeElement.localName;
      const get = (id) => root.getElementById(id);
      get("p").focus();
      get("p").click();
      get("in").focus();
      get("panel").hidePopover();
      const popover = read();
      get("d").focus();
      const dialog = root.querySelector("dialog");
      dialog.showModal();
      dialog.close();
      return { popover, dialog: read() };
    });
    console.log(`${browserName} alone`, JSON.stringify(seen));
    await view.close();
  });

  for (const [layer, inside] of [
    ["popover", "#in-panel"],
    ["popover", "#deep input"],
    ["dialog", "#in-dialog"],
  ]) {
    it(`goes back to the trigger of a ${layer} closed from ${inside}`, async () => {
      const { page, close, focused } = await mount();
      await page.locator(`#${layer}-trigger`).focus();
      await page.keyboard.press("Enter");
      await page.locator(inside).focus();
      await page.keyboard.press("Escape");
      assert.equal(await focused(), `${layer}-trigger`);
      await close();
    });
  }

  it("stays with a reader who pressed another control", async () => {
    const { page, close, focused } = await mount();
    await page.locator("#popover-trigger").click();
    await page.locator("#in-panel").focus();
    await page.locator("#after").click();
    assert.equal(await focused(), "after");
    await close();
  });
});

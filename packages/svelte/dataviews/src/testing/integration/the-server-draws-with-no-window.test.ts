import { createRequestNavigation } from "@canonical/dataviews-core";
import { describe, expect, it } from "vitest";
import {
  createFixtureProvider,
  createLongProvider,
  loadServerPage,
} from "../../../testing/index.js";

/** A provider over an address, which can say a page and an ordering. */
const createAddressed = () =>
  createFixtureProvider(
    createRequestNavigation({
      url: "https://example.test/machines?page=1&size=5",
    }),
  );

/** How many times a page's markup opens an element of a name. */
const count = (markup: string, name: string): number =>
  markup.split(new RegExp(`<${name}[ >]`)).length - 1;

// This file names no environment, so it runs as a server does: the tests that
// hydrate a server's page render it beside a document, where a part that
// reached for the browser as it initialised would find one.
describe("the server draws with no window", () => {
  it("runs where a server does", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it("draws the root, the table and the pagination over an address", async () => {
    const render = await loadServerPage("renderMachinesPage");

    const markup = render({ provider: createAddressed() });

    expect(count(markup, "tr")).toBe(6);
    expect(count(markup, "form")).toBe(2);
    expect(markup).toContain(">RUNNING</b>");
  });

  it("draws the search, the filters and the query bar over an address", async () => {
    const render = await loadServerPage("renderQueryPage");

    const markup = render({
      provider: createFixtureProvider(
        createRequestNavigation({
          url: "https://example.test/machines?status=failed&q=web",
        }),
      ),
    });

    // The search, the filters, the bar's own search, a quick filter's panel
    // and the filters in the bar's disclosure and in its sheet.
    expect(count(markup, "form")).toBe(6);
    expect(count(markup, "dialog")).toBe(1);
    expect(markup).toContain('aria-label="Remove Status is failed"');
    expect(markup).not.toContain("data-hydrated");
  });

  it("draws the search, the filters and the query bar in memory", async () => {
    const render = await loadServerPage("renderQueryPage");

    const markup = render({ provider: createFixtureProvider() });

    // The search and the filters keep their forms, which lead nowhere; the
    // bar draws none.
    expect(count(markup, "form")).toBe(2);
    expect(markup).not.toContain("method=");
    expect(count(markup, "a")).toBe(0);
  });

  it("draws the sort panel's changes as links over an address", async () => {
    const render = await loadServerPage("renderControlsPage");

    const [panel = ""] = render({
      provider: createFixtureProvider(
        createRequestNavigation({
          url: "https://example.test/machines?sort=name__asc&sort=cores__desc",
        }),
      ),
    }).split("</section>");

    // Down and remove for the first term, up and remove for the second.
    expect(count(panel, "li")).toBe(2);
    expect(count(panel, "a")).toBe(4);
    expect(count(panel, "button")).toBe(0);
  });

  it("draws the settings menu's items as links over an address", async () => {
    const render = await loadServerPage("renderControlsPage");

    const markup = render({
      provider: createFixtureProvider(
        createRequestNavigation({ url: "https://example.test/machines" }),
      ),
    });

    expect(markup).toContain('aria-label="Table settings"');
    expect(markup).toContain("table.machines.hidden=status");
    // The heading the application draws stands in the item that hides it.
    expect(markup.replace(/<!--.*?-->/g, "")).toContain("Hide <i>Status</i>");
  });

  it("draws the settings menu's button disabled in memory", async () => {
    const render = await loadServerPage("renderControlsPage");

    const markup = render({ provider: createFixtureProvider() });

    expect(markup).toMatch(/<button[^>]*data-table-settings-menu[^>]*disabled/);
    expect(markup).not.toContain("table.machines.hidden");
  });

  it("draws only that saved views need scripts", async () => {
    const render = await loadServerPage("renderControlsPage");

    const [views = ""] = render({ provider: createFixtureProvider() }).split(
      "</fieldset>",
    );

    expect(views).toContain("<noscript><p");
    expect(count(views, "select")).toBe(0);
    expect(count(views, "dialog")).toBe(0);
  });

  it("draws the action bar only over a selection", async () => {
    const render = await loadServerPage("renderControlsPage");
    const provider = createFixtureProvider();

    // The saved views are a group too.
    expect(count(render({ provider }), "fieldset")).toBe(1);
    provider.store.selection.set(["m-1", "m-2"]);
    const markup = render({ provider });

    expect(count(markup, "fieldset")).toBe(2);
    expect(markup).toContain("2 machines selected");
    expect(markup).toContain(">Archive</button>");
    // A tooltip needs scripts: the control has its name alone.
    expect(markup).toContain('aria-label="Deselect 2 machines"');
    expect(markup).not.toContain('role="tooltip"');
  });

  it("draws every row of a virtualized table", async () => {
    const render = await loadServerPage("renderLongTablePage");

    const markup = render({ provider: createLongProvider(200) });

    expect(count(markup, "tr")).toBe(201);
    expect(markup).toContain('aria-rowcount="201"');
    expect(markup).toContain('aria-rowindex="201"');
  });

  it("draws every way an application fills the table, in memory", async () => {
    const render = await loadServerPage("renderMachinesPage");
    const provider = createFixtureProvider();

    expect(count(render({ provider, content: "none" }), "tr")).toBe(6);
    expect(count(render({ provider, headed: true }), "i")).toBe(1);
    expect(count(render({ provider, twice: true }), "table")).toBe(2);
    expect(count(render({ provider, nested: true }), "table")).toBe(6);
  });
});

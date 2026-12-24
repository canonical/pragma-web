import { createRequestNavigation } from "@canonical/dataviews-core";
import { describe, expect, it } from "vitest";
import {
  createFixtureProvider,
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

// This file names no environment, so it runs as a server does: the other
// tests of a server's page read its markup in a document, where a part that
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

  it("draws every way an application fills the table, in memory", async () => {
    const render = await loadServerPage("renderMachinesPage");
    const provider = createFixtureProvider();

    expect(count(render({ provider, content: "none" }), "tr")).toBe(6);
    expect(count(render({ provider, headed: true }), "i")).toBe(1);
    expect(count(render({ provider, twice: true }), "table")).toBe(2);
    expect(count(render({ provider, nested: true }), "table")).toBe(6);
  });
});
